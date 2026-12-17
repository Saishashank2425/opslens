import mongoose from "mongoose";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { connectToDatabase } from "../src/config/database.js";

const connectionState = vi.hoisted(() => {
  const state = { value: 0 };
  state.connection = {
    get readyState() {
      return state.value;
    },
  };
  return state;
});

vi.mock("mongoose", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    default: {
      ...actual.default,
      get connection() {
        return connectionState.connection;
      },
    },
  };
});

describe("connectToDatabase connection reuse", () => {
  beforeEach(() => {
    connectionState.value = 0;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shares a pending connection between concurrent callers", async () => {
    let finishConnection;
    const connect = vi.spyOn(mongoose, "connect").mockImplementation(() => {
      connectionState.value = 2;
      return new Promise((resolve) => {
        finishConnection = () => {
          connectionState.value = 1;
          resolve(mongoose);
        };
      });
    });

    const first = connectToDatabase("mongodb://example.test/opslens");
    const second = connectToDatabase("mongodb://example.test/opslens");
    expect(connect).toHaveBeenCalledOnce();

    finishConnection();
    await expect(Promise.all([first, second])).resolves.toEqual([
      mongoose.connection,
      mongoose.connection,
    ]);
  });

  it("allows a new connection attempt after a failed attempt", async () => {
    const connect = vi
      .spyOn(mongoose, "connect")
      .mockRejectedValueOnce(new Error("connection failed"))
      .mockImplementation(async () => {
        connectionState.value = 1;
        return mongoose;
      });

    await expect(
      connectToDatabase("mongodb://example.test/opslens"),
    ).rejects.toThrow("connection failed");
    await expect(
      connectToDatabase("mongodb://example.test/opslens"),
    ).resolves.toBe(mongoose.connection);
    expect(connect).toHaveBeenCalledTimes(2);
  });
});
