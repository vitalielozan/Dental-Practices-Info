import mongoose from 'mongoose';
import Praxis from '../models/Praxis.js';

// get all praxen
export async function getPraxen(req, res) {
  const limit = Number(req.query._limit);

  try {
    const query = Praxis.find({}).sort({ createdAt: -1 });

    if (!isNaN(limit) && limit > 0) {
      query.limit(limit);
    }

    const praxen = await query;
    res.status(200).json(praxen);
  } catch (error) {
    res.status(500).json({
      message: 'Error fetching praxen',
      error: error.message,
    });
  }
}

// get all user praxen
export async function getAllUserPraxen(req, res) {
  const { id } = req.params;
  try {
    const praxen = await Praxis.find({ 'praxis.user': id });
    if (!praxen || !praxen.length === 0) {
      return res.status(404).json({ message: 'No praxis found for this user' });
    }
    res.status(200).json(praxen);
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error fetching praxen', error: error.message });
  }
}

// get praxis by id
export async function getPraxis(req, res) {
  const { id } = req.params;
  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Praxis not found' });
    }
    const praxis = await Praxis.findById({ _id: id });
    if (!praxis) {
      return res.status(400).json({ message: 'Praxis not found' });
    }
    res.status(201).json(praxis);
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error fetching praxis', error: error.message });
  }
}

// add praxis
export async function addPraxis(req, res) {
  try {
    const { title, type, location, services, workingHours, praxis } = req.body;

    if (!title || !location) {
      return res.status(400).json({
        message: 'Missing required fields: title, location',
      });
    }

    if (
      !praxis ||
      !Array.isArray(praxis.address) ||
      praxis.address.length === 0 ||
      !praxis.contactEmail ||
      !praxis.contactPhone
    ) {
      return res.status(400).json({
        message:
          'Missing required company fields: address description, contactEmail, or contactPhone.',
      });
    }

    for (const addr of praxis.address) {
      if (!addr.street || !addr.hausNr || !addr.zip || !addr.city) {
        return res.status(400).json({
          message: 'Each address must include street, hausNr, zip, and city.',
        });
      }
    }

    if (!Array.isArray(workingHours) || workingHours.length === 0) {
      return res.status(400).json({
        message: 'Working hours must be provided as an array of days.',
      });
    }

    for (const wh of workingHours) {
      if (!wh.day || !wh.open || !wh.close) {
        return res.status(400).json({
          message: 'Each workingHours entry must include day, open, and close.',
        });
      }
    }

    const newPraxis = new Praxis({
      title,
      type: type || 'Klinik',
      location,
      services: services || [],
      workingHours,
      praxis: {
        description: praxis.description,
        address: praxis.address,
        contactEmail: praxis.contactEmail,
        contactPhone: praxis.contactPhone,
        user: req.user._id,
      },
    });
    const savedPraxis = await newPraxis.save();
    res.status(201).json(savedPraxis);
  } catch (error) {
    console.error('Error creating praxis:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
}

// edit praxis
export async function editPraxis(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Praxis not found.' });
    }
    const praxis = await Praxis.findById(id);
    if (!praxis) {
      return res.status(404).json({ message: 'Praxis not found.' });
    }
    if (!praxis.praxis.user.equals(req.user._id)) {
      return res
        .status(403)
        .json({ message: 'You may only edit your own practice.' });
    }
    Object.assign(praxis, req.body);
    const updatedPraxis = await praxis.save();

    res.status(200).json(updatedPraxis);
  } catch (error) {
    console.error('Error editing praxis::', error.message);
    res.status(500).json({ message: 'Internal server error.' });
  }
}

// remove praxis
export async function deletePraxis(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Praxis not found.' });
    }
    const praxis = await Praxis.findById(id);
    if (!praxis) {
      return res.status(404).json({ message: 'Praxis not found.' });
    }
    if (praxis.praxis.user.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: 'You may only delete your own practice.' });
    }
    await praxis.deleteOne();
    res.status(200).json({ message: 'Praxis successfully deleted.' });
  } catch (error) {
    console.error('Error by deleting praxis', error.message);
    res.status(500).json({ message: 'Internal server error.' });
  }
}
