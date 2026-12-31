/* Sport Hub — home.js  (pestaña Inicio: la pantalla de la mañana)
   De arriba abajo: si los datos son de hoy · qué toca · cómo estoy · la semana · la carrera.
   Los datos los deja en Airtable scripts/manana.py, que corre solo cada mañana.
   Regla de esta pantalla: un dato que no es de hoy nunca se enseña como si lo fuera. */
(function () {
  "use strict";
  const root = document.getElementById("inicio-root");
  if (!root || !window.shAirtable) return;
  const AT = window.shAirtable;
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const go = (v) => { if (window.shShowView) window.shShowView(v); };
  const coach = () => { const f = document.getElementById("coach-fab"); if (f) f.click(); };

  // ---------- fechas ----------
  const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const clave = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const aFecha = (s) => { const p = String(s).slice(0, 10).split("-"); return new Date(+p[0], p[1] - 1, +p[2]); };
  const masDias = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const corta = (s) => { const d = aFecha(s); return d.getDate() + " " + MESES[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? " " + d.getFullYear() : ""); };
  const hora = (d) => String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  const cuando = (iso, hoy) => {
    const d = new Date(iso), k = clave(d);
    return (k === clave(hoy) ? "hoy" : k === clave(masDias(hoy, -1)) ? "ayer" : "el " + corta(k)) + " a las " + hora(d);
  };
  const duracion = (min) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? h + " h" + (m ? " " + m + " min" : "") : m + " min"; };

  function icono(texto) {
    const s = String(texto || "").toLowerCase();
    const T = [["run", "🏃"], ["cycl", "🚴"], ["swim", "🏊"], ["weight", "💪"], ["fuerza", "💪"], ["pilates", "🧘"], ["yoga", "🧘"],
      ["walk", "🚶"], ["hik", "🥾"], ["row", "🚣"], ["hiit", "🔥"], ["functional", "🔥"], ["brick", "🔁"], ["rest", "🛌"]];
    const t = T.find((x) => s.indexOf(x[0]) !== -1);
    return t ? t[1] : "⏱️";
  }

  // ---------- 1. ¿son de hoy los datos? ----------
  const ESPERADAS = ["WHOOP", "Garmin", "Garmin noche", "TrainingPeaks"];

  function revisar(fuentes, ahora) {
    const hoyK = clave(ahora);
    const lista = ESPERADAS.map((nombre) => {
      const f = fuentes.find((x) => x.fuente === nombre);
      if (!f) return { nombre: nombre, nivel: "mal", texto: "no se ha actualizado nunca." };
      if (f.estado === "sin conectar") return { nombre: nombre, nivel: "pend", texto: "sin conectar" };
      const ultimo = f.ultimo_ok ? " Último dato bueno: " + cuando(f.ultimo_ok, ahora) + "." : "";
      if (f.estado === "error") return { nombre: nombre, nivel: "mal", texto: (f.mensaje || "ha fallado.") + ultimo };
      if (!f.ultimo_intento || clave(new Date(f.ultimo_intento)) !== hoyK)
        // Antes de las 9 puede no haber corrido todavía: se dice, pero sin alarma.
        return { nombre: nombre, nivel: ahora.getHours() < 9 ? "pend" : "mal", texto: "hoy no se ha actualizado." + ultimo, parada: true };
      if (f.estado === "pendiente") return { nombre: nombre, nivel: "pend", texto: f.mensaje };
      return { nombre: nombre, nivel: "ok", texto: "" };
    });
    const horas = fuentes.filter((f) => f.estado === "ok" || f.estado === "pendiente").map((f) => f.ultimo_intento).filter(Boolean).sort();
    return { lista: lista, ultima: horas.length ? horas[horas.length - 1] : null };
  }

  function franja(rev, ahora) {
    const mal = rev.lista.filter((x) => x.nivel === "mal");
    let h = "";
    if (mal.length) {
      const todas = rev.lista.every((x) => x.nivel !== "ok");
      h += '<div class="m-aviso" role="alert"><b>' + (todas ? "Estos datos no son de hoy" : "Falta algo de hoy") + '</b>' +
        mal.map((x) => '<p>' + esc(x.nombre) + ": " + esc(x.texto) + '</p>').join("") + '</div>';
    }
    h += '<div class="m-act"><span>' + (rev.ultima ? "Actualizado <b>" + cuando(rev.ultima, ahora) + "</b>" : "Sin actualizar todavía") + '</span>' +
      rev.lista.map((x) => '<span class="m-f ' + (x.nivel === "ok" ? "" : x.nivel) + '"><i></i>' + esc(x.nombre) + (x.texto === "sin conectar" ? " (sin conectar)" : "") + '</span>').join("") + '</div>';
    return h;
  }

  // ---------- 2. qué toca ----------
  function planDe(plan, fuentes, dia) {
    const tp = fuentes.find((f) => f.fuente === "TrainingPeaks") || {};
    // De TrainingPeaks solo vale la última lectura: así no sale un entreno borrado o movido.
    return plan.filter((p) => String(p.fecha).slice(0, 10) === clave(dia) && (p.fuente !== "TrainingPeaks" || p.huella === tp.huella));
  }

  function tarjetaPlan(plan, fuentes, ahora) {
    const hoy = planDe(plan, fuentes, ahora), man = planDe(plan, fuentes, masDias(ahora, 1));
    const tp = fuentes.find((f) => f.fuente === "TrainingPeaks");
    let h = '<div class="card"><p class="eyebrow">Hoy te toca</p>';
    if (hoy.length) {
      h += hoy.map((p) => '<div class="m-ent"><span class="m-ic">' + icono(p.deporte) + '</span><div style="flex:1;min-width:0"><div class="m-tit">' + esc(p.titulo) + '</div>' +
        '<div class="m-sub">' + esc([p.deporte, p.duracion_min ? duracion(p.duracion_min) : ""].filter(Boolean).join(" · ")) + '</div>' +
        (p.detalle ? '<details class="m-det"><summary>Ver el entreno</summary><p>' + esc(p.detalle) + '</p></details>' : "") + '</div></div>').join("");
    } else if (!tp || tp.estado === "sin conectar") {
      h += '<div class="m-sub">Aún no llega tu plan: falta conectar TrainingPeaks.</div>';
    } else if (!tp.ultimo_ok || clave(masDias(new Date(tp.ultimo_ok), 6)) < clave(ahora)) {
      // Cada lectura trae hoy y los 6 días siguientes: si la última es más vieja, no se sabe.
      h += '<div class="m-tit">No se sabe</div><div class="m-sub">Tu plan lleva más de una semana sin actualizarse. Míralo en TrainingPeaks.</div>';
    } else {
      h += '<div class="m-tit">Nada planificado</div>';
    }
    if (man.length) h += '<div class="m-man">Mañana: ' + man.map((p) => '<b>' + esc(p.titulo) + '</b>' + (p.duracion_min ? " · " + duracion(p.duracion_min) : "")).join(" + ") + '</div>';
    return h + '</div>';
  }

  // ---------- 3. cómo estoy ----------
  // Solo hay nota si WHOOP ha puntuado HOY. Las sensaciones cuentan si son de hoy o de ayer.
  function readiness(metr, sens, ahora) {
    const hoyK = clave(ahora), ayerK = clave(masDias(ahora, -1));
    const m = metr.find((f) => f.fecha === hoyK && typeof f.recuperacion_whoop === "number");
    if (!m) return null;
    const ls = sens.find((f) => f.fecha === hoyK || f.fecha === ayerK) || {};
    const comps = [{ w: 35, v: m.recuperacion_whoop }];
    if (typeof m["sueño_total_min"] === "number") comps.push({ w: 20, v: Math.min(100, m["sueño_total_min"] / 480 * 100) });
    const espV = (typeof ls.espalda_noche === "number") ? ls.espalda_noche : ls["espalda_mañana"];
    if (typeof espV === "number") comps.push({ w: 25, v: espV * 10 });
    if (typeof ls.energia_general === "number" || typeof ls.intensidad_gemelos === "number") {
      const en = typeof ls.energia_general === "number" ? ls.energia_general * 10 : 60;
      const mol = typeof ls.intensidad_gemelos === "number" ? 100 - ls.intensidad_gemelos * 10 : 100;
      comps.push({ w: 20, v: (en + mol) / 2 });
    }
    const ws = comps.reduce((a, c) => a + c.w, 0);
    const score = Math.round(comps.reduce((a, c) => a + c.w * c.v, 0) / ws);
    let cat, col, verd;
    if (score >= 80) { cat = "Muy bueno"; col = "var(--azul)"; verd = "Dale caña, con cabeza."; }
    else if (score >= 60) { cat = "Bueno"; col = "var(--azul)"; verd = "Entrena normal."; }
    else if (score >= 40) { cat = "Medio"; col = "var(--mostaza)"; verd = "Entrena, pero sin pasarte."; }
    else { cat = "Malo"; col = "#C2465C"; verd = "Hoy suave: movilidad y técnica."; }
    return { score: score, cat: cat, col: col, verd: verd, m: m };
  }

  // La misma noche vista por los dos aparatos. Si uno no la tiene, su columna sale con rayas.
  function dosFuentes(m) {
    const num = (v, u) => typeof v === "number" ? Math.round(v) + (u ? "<small>" + u + "</small>" : "") : "—";
    const horas = (v) => typeof v === "number" ? Math.floor(v / 60) + "<small>h</small> " + String(Math.round(v % 60)).padStart(2, "0") : "—";
    const fila = (l, w, g) => '<tr><th scope="row">' + l + '</th><td>' + w + '</td><td>' + g + '</td></tr>';
    return '<table class="m-dos"><thead><tr><td></td><th scope="col">WHOOP</th><th scope="col">Garmin</th></tr></thead><tbody>' +
      fila("Dormido", horas(m["sueño_total_min"]), horas(m.garmin_sueno_min)) +
      fila("Variabilidad", num(m.hrv, "ms"), num(m.garmin_hrv, "ms")) +
      fila("Pulso en reposo", num(m.fc_reposo, "ppm"), num(m.garmin_fc_reposo, "ppm")) +
      fila("Su nota", num(m.recuperacion_whoop, "% recup."), num(m.garmin_sueno_nota, "/100 sueño")) + '</tbody></table>';
  }

  function tarjetaEstado(metr, sens, ahora) {
    const rd = readiness(metr, sens, ahora);
    const dehoy = metr.find((f) => f.fecha === clave(ahora)) || {};
    const hayNoche = ["recuperacion_whoop", "sueño_total_min", "garmin_sueno_min"].some((c) => typeof dehoy[c] === "number");
    let h = '<div class="card"><p class="eyebrow">Cómo estoy</p>';
    if (rd) {
      h += '<div class="m-nota"><div class="m-num" style="color:' + rd.col + '">' + rd.score + '<small>/100</small></div>' +
        '<div><div class="m-tit">' + rd.cat + '</div><div class="m-sub">' + rd.verd + '</div></div></div>';
    } else {
      const u = metr.find((f) => typeof f.recuperacion_whoop === "number");
      h += '<div class="m-tit">Sin nota de hoy</div><div class="m-sub">WHOOP no ha dado la recuperación de esta noche.' +
        (u ? " La última que hay es del " + corta(u.fecha) + " (" + u.recuperacion_whoop + "%)." : "") + '</div>';
    }
    return h + (hayNoche ? dosFuentes(dehoy) : "") + '</div>';
  }

  // ---------- 4. la semana (Garmin) ----------
  function tarjetaSemana(entr, ahora) {
    const lunes = masDias(ahora, -((ahora.getDay() + 6) % 7)), pasado = masDias(lunes, -7);
    const garmin = entr.filter((f) => (f.garmin_id || f.strava_id) && f.fecha);
    const entre = (a, b) => garmin.filter((f) => f.fecha >= clave(a) && f.fecha < clave(b));
    const minutos = (l) => l.reduce((s, f) => s + (f.duracion_min || 0), 0);
    const esta = entre(lunes, masDias(lunes, 7)), ant = entre(pasado, lunes);
    const sesiones = (n) => n + (n === 1 ? " sesión" : " sesiones");
    let h = '<div class="card"><p class="eyebrow">Esta semana</p>';
    if (esta.length) {
      h += '<div class="m-tot">' + duracion(minutos(esta)) + '<small>' + sesiones(esta.length) + '</small></div>' +
        esta.map((f) => {
          const d = aFecha(f.fecha);
          return '<div class="m-fila"><span class="d">' + DIAS[d.getDay()] + " " + d.getDate() + '</span><span class="n">' + icono(f.ejercicios) + " " + esc(f.ejercicios) + '</span>' +
            '<span class="c">' + [f.duracion_min ? f.duracion_min + " min" : "", f.distancia_km ? String(f.distancia_km.toFixed(1)).replace(".", ",") + " km" : ""].filter(Boolean).join(" · ") + '</span></div>';
        }).join("");
    } else h += '<div class="m-sub">Todavía sin actividades de Garmin desde el lunes.</div>';
    if (ant.length) h += '<div class="m-man">Semana pasada: <b>' + duracion(minutos(ant)) + '</b> · ' + sesiones(ant.length) + '</div>';
    return h + '</div>';
  }

  // ---------- 5. la carrera ----------
  function tarjetaCarreras(carr, ahora) {
    const hoyK = clave(ahora), vivas = carr.filter((c) => c.f.fecha && c.f.estado !== "Cancelado");
    const prox = vivas.filter((c) => c.f.fecha >= hoyK && !c.f.resultado).sort((a, b) => a.f.fecha < b.f.fecha ? -1 : 1)[0];
    const hechas = vivas.filter((c) => c.f.fecha < hoyK || c.f.resultado).sort((a, b) => a.f.fecha < b.f.fecha ? 1 : -1);
    let h = '<div class="card"><p class="eyebrow">Próxima carrera</p>';
    if (prox) {
      const limpia = {}; Object.keys(prox.f).forEach((k) => { limpia[k] = typeof prox.f[k] === "string" ? esc(prox.f[k]) : prox.f[k]; });
      const hoy0 = masDias(ahora, 0);
      try { h += window.shTarjetaCarrera(limpia, hoy0); }
      catch (e) { h += '<div class="m-tit">' + limpia.nombre + '</div><div class="m-sub">Error en carrera.js: ' + esc(e.message) + '</div>'; }
    } else h += '<div class="m-sub">Aún no hay ninguna apuntada.</div>';
    if (hechas.length) {
      h += '<div class="m-man">Carreras terminadas</div>' + hechas.map((c) =>
        '<div class="m-fila"><span class="n">' + esc(c.f.nombre) + '<div class="m-sub">' + corta(c.f.fecha) + (c.f.objetivo ? " · objetivo: " + esc(c.f.objetivo) : "") + '</div></span>' +
        (c.f.resultado ? '<span class="c"><b style="color:var(--azul)">' + esc(c.f.resultado) + '</b></span>' : "") + '</div>' +
        (c.f.resultado ? "" : '<div class="m-res"><input type="text" id="res-' + c.id + '" aria-label="Resultado" placeholder="¿Cómo fue? (tiempo, puesto…)"><button class="btn btn-primary" data-res="' + c.id + '">Guardar</button></div>')).join("");
    }
    return h + '</div>';
  }

  function ctas() {
    return '<div class="card"><div class="ini-cta">' +
      '<button class="btn btn-primary" id="ini-gen">Generar entreno</button>' +
      '<button class="btn btn-ghost" id="ini-coach">Coach</button>' +
      '<button class="btn btn-ghost" id="ini-dm">Registrar día</button>' +
      '</div></div>';
  }
  function wire() {
    const al = (id, fn) => { const b = document.getElementById(id); if (b) b.addEventListener("click", fn); };
    al("ini-gen", () => go("gen")); al("ini-coach", coach); al("ini-dm", () => go("diario")); al("ini-go-dm", () => go("diario")); al("ini-otra", render);
    root.querySelectorAll("[data-res]").forEach((b) => b.addEventListener("click", async () => {
      const inp = document.getElementById("res-" + b.dataset.res), v = inp.value.trim();
      if (!v) { inp.focus(); return; }
      b.disabled = true; b.textContent = "Guardando…";
      try { await AT.update("competiciones", b.dataset.res, { resultado: v, estado: "Completado" }); render(); }
      catch (e) { b.disabled = false; b.textContent = "Reintentar"; }
    }));
  }

  // ---------- pintar ----------
  let pintada = 0, conEscrituras = 0, turnoPintar = 0;
  async function render() {
    const mio = ++turnoPintar, ahora = new Date();
    pintada = Date.now(); conEscrituras = AT.escrituras();
    const fe = document.getElementById("ini-fecha");
    if (fe) fe.textContent = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"][ahora.getDay()] + ", " + corta(clave(ahora));
    if (!AT.hasToken()) {
      root.innerHTML = '<div class="card"><p class="eyebrow">Bienvenido</p><p class="m-sub">Conecta tu Airtable en <b>Daily Metrics</b> para ver qué te toca, cómo estás y cómo vas.</p>' +
        '<button class="btn btn-primary" id="ini-go-dm" style="margin-top:12px">Ir a Daily Metrics</button></div>' + ctas();
      wire(); return;
    }
    if (!root.innerHTML) root.innerHTML = '<div class="card"><div class="hist-empty">Cargando…</div></div>';
    const desc = [{ field: "fecha", direction: "desc" }];
    const fallidas = [];
    const leer = (tabla, opts) => AT.list(tabla, opts).catch((e) => { fallidas.push(e); return null; });
    const r = await Promise.all([
      leer("fuentes", { maxRecords: 10 }), leer("plan", { maxRecords: 30, sort: desc }),
      leer("metricas", { maxRecords: 14, sort: desc }), leer("sensaciones", { maxRecords: 14, sort: desc }),
      leer("entrenos", { maxRecords: 60, sort: desc }), leer("competiciones", { maxRecords: 30, sort: desc }),
    ]);
    if (mio !== turnoPintar) return; // ya hay otra lectura más nueva en marcha
    if (fallidas.length === r.length) {
      root.innerHTML = '<div class="m-aviso" role="alert"><b>No se han podido leer tus datos</b><p>' +
        (navigator.onLine === false ? "No hay conexión." : esc(fallidas[0].message)) + '</p></div><button class="btn btn-ghost" id="ini-otra">Reintentar</button>';
      wire(); pintada = 0; return;
    }
    const campos = (x) => x.map((y) => y.fields);
    const roto = (titulo) => '<div class="card"><p class="eyebrow">' + titulo + '</p><div class="m-sub">No se ha podido leer ahora mismo. Vuelve a abrir la app en un minuto.</div></div>';
    const [fue, pla, met, sen, ent, car] = r;
    if (fallidas.length) pintada = 0; // al volver a la app se reintenta
    root.innerHTML =
      (fue ? franja(revisar(campos(fue), ahora), ahora) : '<div class="m-aviso" role="alert"><b>No se sabe si los datos son de hoy</b><p>No se ha podido leer la hora de actualización.</p></div>') +
      (pla && fue ? tarjetaPlan(campos(pla), campos(fue), ahora) : roto("Hoy te toca")) +
      (met ? tarjetaEstado(campos(met), campos(sen || []), ahora) : roto("Cómo estoy")) +
      (ent ? tarjetaSemana(campos(ent), ahora) : roto("Esta semana")) +
      (car ? tarjetaCarreras(car.map((c) => ({ id: c.id, f: c.fields })), ahora) : roto("Próxima carrera")) + ctas();
    wire();
  }

  // El móvil deja la app abierta por detrás: al volver a ella por la mañana hay que releer,
  // o enseñaría lo de ayer.
  function siHaceFalta() {
    const otroDia = pintada && clave(new Date(pintada)) !== clave(new Date());
    if (otroDia || Date.now() - pintada > 5 * 60000 || AT.escrituras() !== conEscrituras) render();
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) siHaceFalta(); });
  document.querySelectorAll('.tab[data-view="inicio"]').forEach((t) => t.addEventListener("click", siHaceFalta));
  render();
})();
