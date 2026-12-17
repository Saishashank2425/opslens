import { Incident } from "../models/Incident.js";
import { Service } from "../models/Service.js";
import { ApiError } from "../utils/ApiError.js";

const demoServices = [
  {
    name: "OpsLens Demo Database",
    slug: "opslens-demo-database",
    description: "Primary persistence service for the demo environment.",
    team: "Platform",
  },
  {
    name: "OpsLens Demo Cache",
    slug: "opslens-demo-cache",
    description: "Cache tier for the e-commerce environment.",
    team: "Platform",
  },
  {
    name: "OpsLens Demo API",
    slug: "opslens-demo-api",
    description: "API service that depends on the demo database.",
    team: "Platform",
    dependency: "opslens-demo-database",
  },
  {
    name: "OpsLens Demo Inventory",
    slug: "opslens-demo-inventory",
    description: "Inventory service backed by the demo database and cache.",
    team: "Commerce",
    dependencies: ["opslens-demo-database", "opslens-demo-cache"],
  },
  {
    name: "OpsLens Demo Payments",
    slug: "opslens-demo-payments",
    description: "Payment processing worker backed by the demo database.",
    team: "Commerce",
    dependency: "opslens-demo-database",
  },
  {
    name: "OpsLens Demo Checkout",
    slug: "opslens-demo-checkout",
    description: "Checkout orchestration for the storefront.",
    team: "Commerce",
    dependencies: [
      "opslens-demo-api",
      "opslens-demo-inventory",
      "opslens-demo-payments",
    ],
  },
  {
    name: "OpsLens Demo Storefront",
    slug: "opslens-demo-storefront",
    description: "Customer-facing storefront for the demo shop.",
    team: "Product",
    dependency: "opslens-demo-checkout",
  },
  {
    name: "OpsLens Demo Web",
    slug: "opslens-demo-web",
    description: "Web experience that depends on the demo API.",
    team: "Product",
    dependency: "opslens-demo-api",
  },
];

export async function seedDemo() {
  const reservedSlugs = demoServices.map(({ slug }) => slug);
  const existingServices = await Service.find({
    slug: { $in: reservedSlugs },
  })
    .select("slug isDemo")
    .lean();
  if (existingServices.some((service) => !service.isDemo)) {
    throw new ApiError(
      409,
      "DEMO_SLUG_CONFLICT",
      "A service already uses a reserved demo slug",
    );
  }
  const existingDemoServiceIds = existingServices.map(
    (service) => service._id,
  );
  if (
    existingDemoServiceIds.length > 0 &&
    (await Incident.exists({
      serviceId: { $in: existingDemoServiceIds },
      isDemo: { $ne: true },
    }))
  ) {
    throw new ApiError(
      409,
      "DEMO_INCIDENT_CONFLICT",
      "A non-demo incident is linked to a reserved demo service",
    );
  }

  const services = new Map();
  for (const definition of demoServices) {
    const dependencySlugs = definition.dependencies ??
      (definition.dependency ? [definition.dependency] : []);
    const dependencies = dependencySlugs.map((dependencySlug) =>
      services.get(dependencySlug)?._id,
    );
    if (dependencies.some((dependency) => !dependency)) {
      throw new Error(
        `Demo dependencies for "${definition.slug}" must be seeded first`,
      );
    }

    let service;
    try {
      service = await Service.findOneAndUpdate(
        { slug: definition.slug, isDemo: true },
        {
          $setOnInsert: {
            name: definition.name,
            slug: definition.slug,
            description: definition.description,
            team: definition.team,
            dependencies,
            healthStatus: "healthy",
          },
          $set: { isDemo: true },
        },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
      );
    } catch (error) {
      if (error?.code === 11000) {
        throw new ApiError(
          409,
          "DEMO_SLUG_CONFLICT",
          "A service already uses a reserved demo slug",
        );
      }
      throw error;
    }
    services.set(definition.slug, service);
  }

  const serviceIds = [...services.values()].map((service) => service._id);
  await Service.updateMany(
    { _id: { $in: serviceIds }, healthStatus: { $exists: false } },
    { $set: { healthStatus: "healthy" } },
  );

  return [...services.values()];
}
