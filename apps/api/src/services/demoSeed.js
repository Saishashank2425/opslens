import { Incident } from "../models/Incident.js";
import { Service } from "../models/Service.js";

const demoServices = [
  {
    name: "OpsLens Demo Database",
    slug: "opslens-demo-database",
    description: "Primary persistence service for the demo environment.",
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
    name: "OpsLens Demo Web",
    slug: "opslens-demo-web",
    description: "Web experience that depends on the demo API.",
    team: "Product",
    dependency: "opslens-demo-api",
  },
];

export async function seedDemo() {
  const services = new Map();
  for (const definition of demoServices) {
    const dependency = definition.dependency
      ? services.get(definition.dependency)?._id
      : undefined;
    if (definition.dependency && !dependency) {
      throw new Error(
        `Demo dependency "${definition.dependency}" must be seeded before "${definition.slug}"`,
      );
    }

    const service = await Service.findOneAndUpdate(
      { slug: definition.slug },
      {
        $setOnInsert: {
          name: definition.name,
          slug: definition.slug,
          description: definition.description,
          team: definition.team,
          dependencies: dependency ? [dependency] : [],
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    services.set(definition.slug, service);
  }

  const apiService = services.get("opslens-demo-api");
  const firstSeenAt = new Date();
  const fingerprint = "opslens-demo:api-latency";
  const existingIncident = await Incident.exists({
    serviceId: apiService._id,
    fingerprint,
  });
  if (!existingIncident) {
    try {
      await Incident.updateOne(
        {
          serviceId: apiService._id,
          fingerprint,
          status: { $in: ["open", "investigating"] },
        },
        {
          $setOnInsert: {
            serviceId: apiService._id,
            title: "Elevated API latency",
            description: "Synthetic alert for the OpsLens walkthrough.",
            severity: "high",
            status: "open",
            fingerprint,
            occurrenceCount: 1,
            firstSeenAt,
            lastSeenAt: firstSeenAt,
            activity: [
              {
                type: "incident.created",
                message: "Demo incident created from alert",
                createdAt: firstSeenAt,
              },
            ],
          },
        },
        { upsert: true, setDefaultsOnInsert: true },
      );
    } catch (error) {
      const activeAfterRace = await Incident.exists({
        serviceId: apiService._id,
        fingerprint,
        status: { $in: ["open", "investigating"] },
      });
      if (error.code !== 11000 || !activeAfterRace) throw error;
    }
  }
}
