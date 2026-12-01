import assert from 'node:assert/strict';

export async function initializeTestApplication(database) {
  await database.verifyOwnership();
  const { createApp } = await import('../../src/app.js');
  const { createAuthRouter } = await import('../../src/routes/authRouter.js');
  const { models } = database.connection;
  assert.deepEqual(Object.keys(models).sort(), ['Appointment', 'Comment', 'Favorite', 'Praxis', 'Session', 'User']);
  for (const model of Object.values(models)) {
    assert.equal(model.db, database.connection);
    await database.verifyOwnership();
    await model.createCollection();
    await model.createIndexes();
  }
  return { createApp, createAuthRouter, models };
}
