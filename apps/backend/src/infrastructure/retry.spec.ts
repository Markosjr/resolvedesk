import { retryRead } from "./retry";

describe("retryRead", () => {
  it("faz até duas tentativas adicionais para erro transitório", async () => {
    let attempts = 0;
    const result = await retryRead(
      async () => {
        attempts++;
        if (attempts < 3)
          throw Object.assign(new Error("temporary"), { code: "ECONNRESET" });
        return "ok";
      },
      { backoffMs: 1 },
    );
    expect(result).toBe("ok");
    expect(attempts).toBe(3);
  });
  it("não repete erro permanente", async () => {
    const operation = jest.fn(async () => {
      throw new Error("permanent");
    });
    await expect(retryRead(operation)).rejects.toThrow("permanent");
    expect(operation).toHaveBeenCalledTimes(1);
  });
});
