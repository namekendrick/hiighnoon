import { del, put } from "@vercel/blob";

/**
 * A public Vercel Blob store, reached with its read-write token. A painting's
 * content type comes from its path's extension.
 *
 * @param {{ token: string }} options
 * @returns {import("./index.js").Storage}
 */
export function createStorage({ token }) {
  return {
    async upload(path, image) {
      const { url } = await put(path, Buffer.from(image.data), {
        access: "public",
        // The path's name was checked against the phrase, so Blob mustn't add
        // to it, and it must never replace a painting a puzzle already uses.
        addRandomSuffix: false,
        allowOverwrite: false,
        token,
      });
      return { url };
    },
    async delete(url) {
      await del(url, { token });
    },
  };
}
