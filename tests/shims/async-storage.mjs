const mem = new Map();

export default {
  async getItem(key) {
    return mem.has(key) ? mem.get(key) : null;
  },
  async setItem(key, value) {
    mem.set(key, String(value));
  },
  async removeItem(key) {
    mem.delete(key);
  },
  async clear() {
    mem.clear();
  },
};
