/** A random key. crypto.randomUUID does not exist on a plain http address, such as a phone testing on the local network. */
export function newRequestKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
