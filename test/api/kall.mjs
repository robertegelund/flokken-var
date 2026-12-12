// Kaller en Netlify-funksjon slik Netlify gjør: med en Request og en context med params.
export const kall = (funksjon, metode, sti, { params = {}, headers = {}, body } = {}) => {
    const init = { method: metode, headers }
    if (body !== undefined) {
        init.body = typeof body === "string" || body instanceof Uint8Array ? body : JSON.stringify(body)
        if (typeof body === "object" && !(body instanceof Uint8Array)) init.headers = { "content-type": "application/json", ...headers }
    }
    return funksjon(new Request(`http://localhost${sti}`, init), { params })
}
