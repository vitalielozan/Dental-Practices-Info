import { activePractice } from './practiceLifecycle.js';

const keys = ['q', 'city', 'zip', 'service', 'sort', 'page', 'limit'];
const collation = { locale: 'de', strength: 2 };
const literal = (value) => new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

export function parsePracticeSearch(query) {
  if (Object.entries(query).some(([key, value]) => !keys.includes(key) || typeof value !== 'string')) return null;
  const { q = '', city = '', zip = '', service = '', sort = 'newest', page = '1', limit = '20' } = query;
  if ([q, city, service].some((value) => value.length > 100 || /[\p{Cc}]/u.test(value)) ||
    (zip && !/^\d{1,5}$/.test(zip)) || !['newest', 'name'].includes(sort) ||
    !/^[1-9]\d{0,3}$/.test(page) || +page > 1000 || !/^[1-9]\d?$/.test(limit) || +limit > 50) return null;

  const filter = { ...activePractice };
  if (q.trim()) filter.title = literal(q.trim());
  if (city.trim()) filter.$or = [{ location: literal(city.trim()) }, { 'praxis.address.city': literal(city.trim()) }];
  if (zip) filter['praxis.address.zip'] = zip.length === 5 ? zip : new RegExp(`^${zip}`);
  if (service.trim()) filter.services = literal(service.trim());
  return {
    filter, page: +page, limit: +limit, sort: sort === 'name' ? { title: 1, _id: 1 } : { createdAt: -1, _id: -1 },
    collation: sort === 'name' ? collation : undefined,
  };
}
