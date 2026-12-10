const allowedSpecies = /^[A-Z][a-z]? (I|II|III|IV|V|VI|VII|VIII|IX|X)$/;

// Elements Z = 100–118 (Fm through Og) have no optical line spectra in NIST ASD
const NO_NIST_OPTICAL_DATA = new Set([
  "Fm", "Md", "No", "Lr", "Rf", "Db", "Sg", "Bh", "Hs",
  "Mt", "Ds", "Rg", "Cn", "Nh", "Fl", "Mc", "Lv", "Ts", "Og"
]);

module.exports = async function handler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    response.status(405).send("Method not allowed");
    return;
  }

  const species = request.query.species;
  if (typeof species !== "string" || !allowedSpecies.test(species)) {
    response.status(400).send("Invalid spectrum species");
    return;
  }

  const symbol = species.split(" ").at(0);
  if (NO_NIST_OPTICAL_DATA.has(symbol)) {
    response.status(404).send(`No optical spectrum data is recorded in NIST ASD for ${symbol}.`);
    return;
  }

  // Use only supported NIST ASD lines1.pl parameters (avoids "Unknown parameter" error)
  const params = new URLSearchParams({
    spectra: species,
    low_w: "380",
    upp_w: "700",
    unit: "1",
    format: "0",
    line_out: "0",
    en_unit: "0",
    output: "0",
    page_size: "15",
    show_obs_wl: "1",
    show_calc_wl: "1",
    intens_out: "on"
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const upstream = await fetch(`https://nist.gov{params}`, {
      headers: { "User-Agent": "Chemica/1.0 (NIST ASD spectrum viewer)" },
      redirect: "follow",
      signal: controller.signal
    });

    if (!upstream.ok) {
      response.status(502).send("NIST Atomic Spectra Database request failed");
      return;
    }

    const html = await upstream.text();

    // Catch NIST's HTML error / empty-line pages so the frontend gets a clear 404
    if (html.includes("Error Message:") || html.includes("No lines are available")) {
      response.status(404).send(`No visible lines (380–700 nm) found in NIST ASD for ${species}.`);
      return;
    }

    response.setHeader("Content-Type", "text/html; charset=utf-8");
    response.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    response.status(200).send(html);
  } catch (error) {
    response.status(502).send("NIST Atomic Spectra Database is unavailable");
  } finally {
    clearTimeout(timeout);
  }
};
