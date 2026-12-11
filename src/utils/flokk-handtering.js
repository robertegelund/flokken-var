export const hentFlokkMedlemmer = async () => {
    try {
        const respons = await fetch("/api/flokkmedlemmer")
        if (!respons.ok) {
            return []
        }
        return await respons.json()
    }
    catch (error) {
        console.error(error)
        return []
    }
}

export const velgFlokk = (flokkMedlemmer, flokk) =>
    flokk === "alle" ? flokkMedlemmer : flokkMedlemmer.filter(medlem => medlem.kategori === flokk)

export const sokIFlokk = (flokkMedlemmer, sokeord) =>
    flokkMedlemmer.filter(medlem => medlem.beskrivelse.toLowerCase().includes(sokeord.toLowerCase()))
