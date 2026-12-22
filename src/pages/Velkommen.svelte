<script>
    import { lenkeKlikk } from "../utils/router.js"
</script>

<section class="velkomstside" id="hovedinnhold" tabindex="-1">
    <h1 class="velkomstside-overskrift">Flokken <span>vår.</span></h1>
    <p class="velkomstside-avsnitt">Smak på orda ovenfor. Per Fugelli snakket om flokken vår gjentatte ganger.
        Hva mente han egentlig? Vi lever alle i en og samme flokk. Med våre gleder, med våre sorger.
        Vi er individer, avhengige av hverandre – i det enkle og utfordrende. En del av samme livsprosjekt.
        Selv om du føler deg aleine, er du ikke aleine. Dette er en testversjon under arbeid. Historiene og fagfolkene er fiktive.
        <a href="/historier" class="lenke-knapp" on:click={lenkeKlikk("/historier")}><b>Les og del historiene.</b></a>
        <a href="/fagfolk" class="lenke-knapp" on:click={lenkeKlikk("/fagfolk")}><b>Møt fagfolkene.</b></a>
        <a href="/tall" class="lenke-knapp" on:click={lenkeKlikk("/tall")}><b>Se tallene om psykisk helse.</b></a>
    </p>
</section>

<style>
    .velkomstside {
        width: 100%;
        /* min-height i stedet for height: på lave skjermer (mobil i liggende
           format, 200 % zoom) vokser siden i stedet for at overskriften kuttes
           over toppen av vinduet (WCAG 1.4.10 Dynamisk tilpasning). */
        min-height: 100vh;
        min-height: 100dvh;
        padding: 2rem 0;
        background-image: url("../images/per.jpg");
        background-size: cover;
        filter: opacity(0.95);
        color: white;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
    }

    .velkomstside span {
        color: #ccc;
        text-shadow: 0 2px 8px rgba(0, 0, 0, 0.85);
    }

    .velkomstside-overskrift {
        display: inline-block;
        font-size: clamp(4rem, 2rem + 8vw, 12rem);
        line-height: 1.1;
        margin: 0;
        text-align: center;
        text-shadow: 0 2px 8px rgba(0, 0, 0, 0.85);
        background-color: rgba(0, 0, 0, 0.65);
        padding: 0.5rem 2rem;
        border-radius: 0.3rem;
    }

    .velkomstside-avsnitt {
        width: min(80%, 90rem);
        font-size: clamp(2rem, 1.3rem + 1.4vw, 4rem);
        margin: 1.5rem;
        padding: 2rem 3rem;
        background-color: rgba(0, 0, 0, 0.7);
        border-radius: 0.2rem;
        letter-spacing: 0.05rem;
        line-height: 1.5;
    }

    .velkomstside-avsnitt b {
        color: gold;
        cursor: pointer;
        text-decoration: underline;
    }

    .lenke-knapp {
        border: none;
        background: transparent;
        color: inherit;
        display: block;
        text-align: left;
        /* Trykkflater på minst 44 px med luft mellom (WCAG 2.5.8 krever 24 px). */
        margin: 0.4em 0 0;
        padding: 0.4em 0;
        text-decoration: none;
    }

    /* Luft mellom introteksten og lenkene. */
    .lenke-knapp:first-of-type {
        margin-top: 1em;
    }
</style>