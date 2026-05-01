const Plan = require('../models/Plan');

const seedPlans = [
  { name: 'Seedling Starter', lemonVariantId: 'replace-seedling-starter-variant-id', currency: 'USD', type: 'standard', provider: 'Azure', cpu: 1, ram: 1, storage: 4, price: 4.18, features: ['Entry world hosting', 'DDoS Protection', 'Quick setup queue'] },
  { name: 'Coal Core', lemonVariantId: 'replace-coal-core-variant-id', currency: 'USD', type: 'standard', provider: 'Azure', cpu: 2, ram: 1, storage: 4, price: 6, features: ['Better CPU burst', 'DDoS Protection', 'Quick setup queue'] },
  { name: 'Redstone Plus', lemonVariantId: 'replace-redstone-plus-variant-id', currency: 'USD', type: 'premium', provider: 'DigitalOcean', cpu: 2, ram: 4, storage: 4, price: 12, features: ['Higher RAM headroom', 'Priority queue', 'Advanced routing'] },
  { name: 'Pocket Realm', lemonVariantId: 'replace-pocket-realm-variant-id', currency: 'USD', type: 'standard', provider: 'Azure', cpu: 1, ram: 0.5, storage: 10, price: 2, features: ['Budget-friendly server', 'Basic backups', 'Solo/small friend groups'] },
  { name: 'Survival Grove', lemonVariantId: 'replace-survival-grove-variant-id', currency: 'USD', type: 'standard', provider: 'Azure', cpu: 1, ram: 1, storage: 25, price: 4, features: ['Balanced storage', 'Basic backups', 'Stable gameplay profile'] },
  { name: 'Village Hub', lemonVariantId: 'replace-village-hub-variant-id', currency: 'USD', type: 'premium', provider: 'DigitalOcean', cpu: 1, ram: 2, storage: 50, price: 9, features: ['Community-focused', 'Priority support lane', 'Expanded storage'] },
  { name: 'Netherite Peak', lemonVariantId: 'replace-netherite-peak-variant-id', currency: 'USD', type: 'premium', provider: 'DigitalOcean', cpu: 2, ram: 2, storage: 60, price: 15, features: ['Best value high-tier', 'Priority queue', 'High-speed storage'] },
];

async function seedDefaultPlans() {
  const names = seedPlans.map((plan) => plan.name);

  await Promise.all(
    seedPlans.map(async (plan) => {
      const existing = await Plan.findOne({ name: plan.name }).lean();
      const isPlaceholder = typeof plan.lemonVariantId === 'string' && plan.lemonVariantId.startsWith('replace-');
      const resolvedVariantId = isPlaceholder && existing?.lemonVariantId
        ? existing.lemonVariantId
        : plan.lemonVariantId;

      return Plan.updateOne(
        { name: plan.name },
        {
          $set: {
            type: plan.type,
            provider: plan.provider,
            cpu: plan.cpu,
            ram: plan.ram,
            storage: plan.storage,
            price: plan.price,
            currency: plan.currency,
            lemonVariantId: resolvedVariantId,
            features: plan.features,
            active: true,
          },
        },
        { upsert: true }
      );
    })
  );

  await Plan.updateMany({ name: { $nin: names } }, { $set: { active: false } });
  console.info('[seed] plans synchronized');
}

module.exports = { seedDefaultPlans };
