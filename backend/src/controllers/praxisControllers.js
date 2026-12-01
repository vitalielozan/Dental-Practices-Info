import Praxis from '../models/Praxis.js';
import User from '../models/User.js';
import { hasOnlyFields, sameId } from '../middleware/authorization.js';
import { serializePractice } from '../services/resourceSerializers.js';
import { activePractice, withMutationScope } from '../services/practiceLifecycle.js';
import { parsePracticeSearch } from '../services/practiceSearch.js';

const topFields = ['title', 'type', 'location', 'services', 'workingHours', 'praxis'];
const detailFields = ['description', 'address', 'contactEmail', 'contactPhone'];
const addressFields = ['street', 'hausNr', 'zip', 'city'];
const hourFields = ['day', 'open', 'close'];
const text = (value) => typeof value === 'string' && value.trim().length > 0;
const optionalText = (value) => typeof value === 'string';
const ownPractice = (req) => ({ _id: req.params.id, 'praxis.user': req.user._id });

function validateInput(body, creating) {
  if (!hasOnlyFields(body, topFields) || (!creating && Object.keys(body).length === 0)) return false;
  for (const field of ['title', 'type', 'location']) {
    if (field in body && !text(body[field])) return false;
  }
  if (creating && (!text(body.title) || !text(body.location))) return false;
  if ('services' in body && (!Array.isArray(body.services) || !body.services.every(optionalText))) return false;
  if ('workingHours' in body && (!Array.isArray(body.workingHours) ||
    (creating && body.workingHours.length === 0) ||
    !body.workingHours.every((entry) => hasOnlyFields(entry, hourFields) &&
      text(entry.day) && optionalText(entry.open) && optionalText(entry.close)))) return false;
  if ('praxis' in body) {
    const detail = body.praxis;
    if (!hasOnlyFields(detail, detailFields) || Object.keys(detail).length === 0) return false;
    if ('description' in detail && !optionalText(detail.description)) return false;
    for (const field of ['contactEmail', 'contactPhone']) {
      if (field in detail && !optionalText(detail[field])) return false;
    }
    if ('address' in detail && (!Array.isArray(detail.address) ||
      detail.address.length === 0 || !detail.address.every((entry) =>
        hasOnlyFields(entry, addressFields) && addressFields.every((field) => text(entry[field]))))) return false;
    if (creating && (!Array.isArray(detail.address) || !text(detail.contactEmail) ||
      !text(detail.contactPhone))) return false;
  } else if (creating) return false;
  return true;
}

export async function getPraxen(req, res) {
  try {
    const rawLimit = req.query._limit;
    if (Object.keys(req.query).some((key) => key !== '_limit') ||
      (rawLimit !== undefined && (typeof rawLimit !== 'string' || !/^[1-9]\d{0,2}$/.test(rawLimit) || Number(rawLimit) > 100))) {
      return res.status(400).json({ message: 'Invalid limit' });
    }
    const query = Praxis.find(activePractice).sort({ createdAt: -1, _id: -1 }).limit(Number(rawLimit ?? 100));
    res.status(200).json((await query).map(serializePractice));
  } catch {
    res.status(500).json({ message: 'Error fetching praxen' });
  }
}

export async function searchPraxen(req, res) {
  const params = parsePracticeSearch(req.query);
  if (!params) return res.status(400).json({ message: 'Invalid search parameters' });
  const { filter, sort, collation, page, limit } = params;
  try {
    const results = Praxis.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).maxTimeMS(3000);
    const count = Praxis.countDocuments(filter).maxTimeMS(3000);
    if (collation) {
      results.collation(collation);
      count.collation(collation);
    }
    const [items, total] = await Promise.all([results, count]);
    return res.json({ items: items.map(serializePractice), page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch {
    return res.status(503).json({ message: 'Practice search unavailable' });
  }
}

export async function getAllUserPraxen(req, res) {
  if (!sameId(req.params.id, req.user._id)) {
    return res.status(404).json({ message: 'Praxen not found' });
  }
  try {
    const praxen = await Praxis.find({ 'praxis.user': req.user._id });
    res.status(200).json(praxen.map((value) => ({ ...serializePractice(value), archivedAt: value.archivedAt ?? null })));
  } catch {
    res.status(500).json({ message: 'Error fetching praxen' });
  }
}

export async function getPraxis(req, res) {
  try {
    const praxis = await Praxis.findOne({ _id: req.params.id, ...activePractice });
    if (!praxis) return res.status(404).json({ message: 'Praxis not found' });
    res.status(200).json(serializePractice(praxis));
  } catch {
    res.status(500).json({ message: 'Error fetching praxis' });
  }
}

export async function getOwnedPraxis(req, res) {
  try {
    const praxis = await Praxis.findOne(ownPractice(req));
    if (!praxis) return res.status(404).json({ message: 'Praxis not found' });
    return res.json({ ...serializePractice(praxis), archivedAt: praxis.archivedAt ?? null });
  } catch {
    return res.status(500).json({ message: 'Error fetching praxis' });
  }
}

export async function addPraxis(req, res) {
  if (!validateInput(req.body, true)) return res.status(400).json({ message: 'Invalid praxis fields' });
  try {
    const { title, type, location, services, workingHours, praxis } = req.body;
    return await withMutationScope('owner', req.user._id, async () => {
      if (!await User.exists({ _id: req.user._id, role: 'dentist' })) return res.sendStatus(403);
      const saved = await Praxis.create({
        title, type: type || 'Klinik', location, services: services || [], workingHours,
        praxis: {
          description: praxis.description || '',
          address: praxis.address.map(({ street, hausNr, zip, city }) => ({ street, hausNr, zip, city })),
          contactEmail: praxis.contactEmail,
          contactPhone: praxis.contactPhone,
          user: req.user._id,
        },
      });
      return res.status(201).json(serializePractice(saved));
    });
  } catch {
    res.status(500).json({ message: 'Error creating praxis' });
  }
}

export async function editPraxis(req, res) {
  if (!validateInput(req.body, false)) return res.status(400).json({ message: 'Invalid praxis fields' });
  try {
    const fields = {};
    for (const field of topFields) {
      if (field !== 'praxis' && Object.hasOwn(req.body, field)) fields[field] = req.body[field];
    }
    if (req.body.praxis) {
      for (const field of detailFields) {
        if (Object.hasOwn(req.body.praxis, field)) fields[`praxis.${field}`] = req.body.praxis[field];
      }
    }
    const praxis = await Praxis.findOneAndUpdate(
      { ...ownPractice(req), ...activePractice }, { $set: fields }, { returnDocument: 'after', runValidators: true },
    );
    if (!praxis) return res.status(404).json({ message: 'Praxis not found' });
    res.status(200).json(serializePractice(praxis));
  } catch {
    res.status(500).json({ message: 'Error editing praxis' });
  }
}

export async function archivePraxis(req, res) {
  try {
    return await withMutationScope('practice', req.params.id, async () => {
      const archivedAt = new Date();
      const result = await Praxis.findOneAndUpdate({ ...ownPractice(req), ...activePractice },
        { $set: { archivedAt } }, { returnDocument: 'after' });
      if (!result) return res.status(404).json({ message: 'Praxis not found' });
      return res.json({ archivedAt });
    });
  } catch {
    res.status(500).json({ message: 'Error archiving praxis' });
  }
}
