// Enkel erstatning for @netlify/blobs med de metodene funksjonene bruker.
const lagre = new Map()

export const getStore = (navn) => {
    if (!lagre.has(navn)) lagre.set(navn, new Map())
    const lager = lagre.get(navn)
    return {
        set: async (key, data, { metadata } = {}) => { lager.set(key, { data, metadata }) },
        setJSON: async (key, data) => { lager.set(key, { data: JSON.stringify(data) }) },
        get: async (key) => (lager.has(key) ? JSON.parse(lager.get(key).data) : null),
        getWithMetadata: async (key) => lager.get(key) ?? null,
        delete: async (key) => { lager.delete(key) },
        list: async () => ({ blobs: [...lager.keys()].map(key => ({ key })) }),
    }
}

export const finnes = (navn, key) => lagre.get(navn)?.has(key) ?? false
