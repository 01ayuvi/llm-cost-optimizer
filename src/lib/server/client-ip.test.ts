import { describe, expect, it } from "vitest";
import { clientIp, hashIp } from "./client-ip";

describe("visitor hashing", () => {
  it("never contains the IP, and changes with the secret", () => {
    const hash = hashIp("203.0.113.7", "secret-a");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).toBe(hashIp("203.0.113.7", "secret-a"));
    expect(hash).not.toBe(hashIp("203.0.113.7", "secret-b"));
    expect(hash).not.toBe(hashIp("203.0.113.8", "secret-a"));
  });

  it("treats one IPv6 network as one visitor", () => {
    const hash = (ip: string) => hashIp(ip, "s");
    expect(hash("2001:db8:1:2:aaaa::1")).toBe(hash("2001:0db8:0001:0002:bbbb:0:0:9"));
    expect(hash("2001:db8:1:2::1")).not.toBe(hash("2001:db8:1:3::1"));
  });

  it("reads the first address in the header", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});
