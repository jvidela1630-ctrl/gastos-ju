/* Control de gastos Ju — lógica de la app (sin dependencias). */
(() => {
  'use strict';

  // ============================================================
  // Constantes y datos iniciales
  // ============================================================
  const STORAGE_KEY = 'gastosJu.datos.v1';
  const VERSION_DATOS = 1; // se mantiene la misma clave: los datos viejos siguen sirviendo

  // Los 12 rubros que rodean el gráfico.
  const RUBROS = {
    vivienda: ['Vivienda', '#3f51b5', 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6'],
    servicios: ['Servicios', '#ffa726', 'M13 3L5 13h6l-1 8 9-11h-6z'],
    suscripciones: ['Suscripc.', '#ec407a', 'M4 6h16v12H4zM10 9l5 3-5 3z'],
    negocio: ['Negocio', '#00bcd4', 'M4 8h16v12H4zM9 8V4h6v4M4 13h16'],
    educacion: ['Educación', '#7e57c2', 'M3 9l9-5 9 5-9 5zM7 12v5c3 3 7 3 10 0v-5'],
    comida: ['Comida', '#039be5', 'M4 10h16l-2 10H6zM8 10l4-6 4 6'],
    transporte: ['Transporte', '#f57c00', 'M6 4h12v13H6zM6 11h12M9 17v3M15 17v3M9 14h.01M15 14h.01'],
    salud: ['Salud', '#00b050', 'M12 4v16M4 12h16'],
    compras: ['Compras', '#8d5a4e', 'M6 8h12l1 12H5zM9 10V6a3 3 0 016 0v4'],
    ocio: ['Ocio', '#ef4444', 'M4 9a2 2 0 002-2h12a2 2 0 002 2v6a2 2 0 00-2 2H6a2 2 0 00-2-2zM14 7v10'],
    ahorro: ['Ahorro', '#26a69a', 'M5 11a7 6 0 0114 0v3l-2 2v3h-3v-2h-4v2H7v-3l-2-2zM10 8h4'],
    otros: ['Otros', '#607d8b', 'M6 12h.01M12 12h.01M18 12h.01']
  };
  const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

  function rubroPorNombre(nombre, categoria) {
    if (categoria === 'reserva') return 'ahorro';
    const n = String(nombre).toLowerCase();
    if (/alquiler|expensa|hipoteca/.test(n)) return 'vivienda';
    if (/luz|gas|agua|endeza|internet|tuenti|celular|tel[eé]fono|servicios gen/.test(n)) return 'servicios';
    if (/chatgpt|claude|netflix|spotify|disney|youtube|canva/.test(n)) return 'suscripciones';
    if (/sucuchito|tienda|publicidad/.test(n)) return 'negocio';
    if (/escuela|curso|cuota escolar|facultad/.test(n)) return 'educacion';
    if (/servicios sociales|obra social|prepaga|salud/.test(n)) return 'salud';
    return 'otros';
  }
  const esRubro = (r) => Object.prototype.hasOwnProperty.call(RUBROS, r);
  const extrasConcepto = (c) => ({
    rubro: esRubro(c.rubro) ? c.rubro : rubroPorNombre(c.nombre, c.categoria),
    debito: c.debito === true,
    cuotas: Number(c.cuotas) > 0 ? Math.round(Number(c.cuotas)) : null,
    cuotaDesde: /^\d{4}-\d{2}$/.test(c.cuotaDesde) ? c.cuotaDesde : null
  });
  const difMeses = (a, b) => { const [y1, m1] = a.split('-').map(Number); const [y2, m2] = b.split('-').map(Number); return (y2 - y1) * 12 + (m2 - m1); };
  const nroCuota = (c, clave) => (c.cuotas && c.cuotaDesde ? difMeses(c.cuotaDesde, clave) + 1 : null);
  const activoEn = (c, clave) => { const n = nroCuota(c, clave); return c.activo && (n === null || (n >= 1 && n <= c.cuotas)); };

  const CATEGORIAS = { consumo: 'Consumo', reserva: 'Reserva/Ahorro' };

  const CONCEPTOS_INICIALES = [
    ['Alquiler', 'consumo'], ['Luz', 'consumo'], ['Servicios sociales', 'consumo'],
    ['Gas', 'consumo'], ['Endeza (agua)', 'consumo'], ['Servicios generales', 'consumo'],
    ['Tuenti', 'consumo'], ['Escuela de arte', 'consumo'], ['Tienda Sucuchito', 'consumo'],
    ['ChatGPT', 'consumo'], ['Claude', 'consumo'], ['ARQ', 'consumo'],
    ['Reserva vacaciones', 'reserva'], ['Reserva mensual', 'reserva']
  ];
  const MEDIOS_INICIALES = ['Francés', 'ARQ', 'Mercado Pago', 'Cuenta DNI'];

  const TITULOS = { inicio: 'Gastos Ju', mes: 'Gastos fijos', hormiga: 'Gastos hormiga', debitos: 'Débitos', avisos: 'Avisos y promos', historial: 'Historial', config: 'Ajustes' };

  const ICON = {
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    alerta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7v6M12 17h.01"/></svg>',
    arriba: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>',
    abajo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    cerrar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>'
  };

  // ============================================================
  // Utilidades
  // ============================================================
  const $ = (sel, root = document) => root.querySelector(sel);

  const uid = () => {
    try { if (crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) { /* sin contexto seguro */ }
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  };

  const esc = (v) => String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const fmtMoneda = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = (n) => fmtMoneda.format(Number(n) || 0);

  // Número para un campo editable: "12.345,67" o "12.345"
  const montoParaInput = (n) => {
    if (n == null || n === '' || isNaN(n)) return '';
    const entero = Math.round(n * 100) % 100 === 0;
    return new Intl.NumberFormat('es-AR', { minimumFractionDigits: entero ? 0 : 2, maximumFractionDigits: 2 }).format(n);
  };

  // Acepta "12.345,67", "12345,67", "12345.67", "$ 12.345". Devuelve null si está vacío y NaN si es inválido.
  const parseMonto = (str) => {
    let s = String(str == null ? '' : str).replace(/[\s$ ]/g, '');
    if (!s) return null;
    if (s.includes(',')) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
      s = s.replace(/\./g, '');
    }
    if (!/^\d+(\.\d+)?$/.test(s)) return NaN;
    const n = Number(s);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
  };

  const pad2 = (n) => String(n).padStart(2, '0');
  const hoyISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
  const mesActual = () => hoyISO().slice(0, 7);
  const sumarMeses = (clave, n) => {
    const [y, m] = clave.split('-').map(Number);
    const d = new Date(y, m - 1 + n, 1);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  };
  const nombreMes = (clave) => {
    const [y, m] = clave.split('-').map(Number);
    const s = new Date(y, m - 1, 1).toLocaleDateString('es-AR', { month: 'long' });
    return s.charAt(0).toUpperCase() + s.slice(1) + ' ' + y;
  };
  const diasDelMes = (clave) => { const [y, m] = clave.split('-').map(Number); return new Date(y, m, 0).getDate(); };
  const ddmm = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : '');
  const fechaLarga = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '');

  const esMes = (k) => /^\d{4}-\d{2}$/.test(k);
  const esFecha = (k) => /^\d{4}-\d{2}-\d{2}$/.test(k);

  // ============================================================
  // Estado y almacenamiento
  // ============================================================
  let guardadoOk = true;
  let avisoInicial = null;

  function estadoInicial() {
    return {
      version: VERSION_DATOS,
      conceptos: CONCEPTOS_INICIALES.map(([nombre, categoria], i) => ({
        id: uid(), nombre, categoria,
        montoEstimado: null, vencimientoDia: null, medioSugeridoId: null, alias: '',
        activo: true, orden: i, ...extrasConcepto({ nombre, categoria })
      })),
      medios: MEDIOS_INICIALES.map((nombre) => ({ id: uid(), nombre, cierreDia: null, vencDia: null })),
      meses: {}, hormiga: [], ingresos: [], promos: [], topeHormiga: null
    };
  }

  function esEstadoValido(d) {
    return !!d && typeof d === 'object' && Array.isArray(d.conceptos) && Array.isArray(d.medios) &&
      !!d.meses && typeof d.meses === 'object' && !Array.isArray(d.meses);
  }

  const numOrNull = (v) => (v == null || v === '' || isNaN(Number(v)) ? null : Number(v));
  const diaOrNull = (v) => { const n = numOrNull(v); return n && n >= 1 && n <= 31 ? Math.round(n) : null; };

  // Completa campos faltantes (sirve para respaldos viejos o editados a mano).
  function normalizar(d) {
    const medios = d.medios
      .filter((m) => m && typeof m.nombre === 'string' && m.nombre.trim())
      .map((m) => ({ id: String(m.id || uid()), nombre: m.nombre.trim(), cierreDia: diaOrNull(m.cierreDia), vencDia: diaOrNull(m.vencDia) }));
    const lista = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
    const hormiga = lista(d.hormiga).filter((g) => esFecha(g.fecha) && Number(g.monto) > 0).map((g) => ({
      id: String(g.id || uid()), fecha: g.fecha, monto: Number(g.monto), rubro: esRubro(g.rubro) ? g.rubro : 'otros',
      medioId: g.medioId ? String(g.medioId) : null, medioNombre: g.medioNombre ? String(g.medioNombre) : null, nota: String(g.nota || '')
    }));
    const ingresos = lista(d.ingresos).filter((g) => esFecha(g.fecha) && Number(g.monto) > 0).map((g) => ({
      id: String(g.id || uid()), fecha: g.fecha, monto: Number(g.monto), nombre: String(g.nombre || 'Ingreso')
    }));
    const promos = lista(d.promos).filter((p) => p.titulo).map((p) => ({
      id: String(p.id || uid()), titulo: String(p.titulo), medioId: p.medioId ? String(p.medioId) : null,
      dias: Array.isArray(p.dias) ? p.dias.map(Number).filter((n) => n >= 0 && n <= 6) : [],
      desde: esFecha(p.desde) ? p.desde : null, hasta: esFecha(p.hasta) ? p.hasta : null, nota: String(p.nota || '')
    }));
    const conceptos = d.conceptos
      .filter((c) => c && typeof c.nombre === 'string' && c.nombre.trim())
      .map((c, i) => ({
        id: String(c.id || uid()),
        nombre: c.nombre.trim(),
        categoria: c.categoria === 'reserva' ? 'reserva' : 'consumo',
        montoEstimado: numOrNull(c.montoEstimado),
        vencimientoDia: diaOrNull(c.vencimientoDia),
        medioSugeridoId: c.medioSugeridoId ? String(c.medioSugeridoId) : null,
        alias: typeof c.alias === 'string' ? c.alias.trim() : '',
        activo: c.activo !== false,
        ...extrasConcepto(c),
        orden: Number.isFinite(Number(c.orden)) ? Number(c.orden) : i
      }));
    const meses = {};
    Object.keys(d.meses).filter(esMes).forEach((k) => {
      const m = d.meses[k];
      const pagos = (m && Array.isArray(m.pagos) ? m.pagos : []).filter((p) => p && p.nombre).map((p, i) => ({
        id: String(p.id || uid()),
        conceptoId: p.conceptoId ? String(p.conceptoId) : null,
        nombre: String(p.nombre),
        categoria: p.categoria === 'reserva' ? 'reserva' : 'consumo',
        montoEstimado: numOrNull(p.montoEstimado),
        vencimientoDia: diaOrNull(p.vencimientoDia),
        medioSugeridoId: p.medioSugeridoId ? String(p.medioSugeridoId) : null,
        alias: typeof p.alias === 'string' ? p.alias : '',
        ...extrasConcepto(p),
        orden: Number.isFinite(Number(p.orden)) ? Number(p.orden) : i,
        estado: p.estado === 'pagado' ? 'pagado' : 'pendiente',
        montoPagado: numOrNull(p.montoPagado),
        medioUsadoId: p.medioUsadoId ? String(p.medioUsadoId) : null,
        medioUsadoNombre: p.medioUsadoNombre ? String(p.medioUsadoNombre) : null,
        fechaPago: esFecha(p.fechaPago) ? p.fechaPago : null,
        nota: typeof p.nota === 'string' ? p.nota : ''
      }));
      meses[k] = { pagos };
    });
    return { version: VERSION_DATOS, conceptos, medios, meses, hormiga, ingresos, promos, topeHormiga: numOrNull(d.topeHormiga), presetDebitos: d.presetDebitos === true };
  }

  function cargar() {
    let crudo = null;
    try {
      crudo = localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      guardadoOk = false;
      return estadoInicial();
    }
    if (!crudo) return null; // primera vez
    try {
      const d = JSON.parse(crudo);
      if (esEstadoValido(d)) return normalizar(d);
    } catch (e) { /* datos dañados */ }
    // No se pierde nada: se guarda una copia de lo que había antes de empezar de nuevo.
    try { localStorage.setItem(`${STORAGE_KEY}.danado.${Date.now()}`, crudo); } catch (e) { /* sin espacio */ }
    avisoInicial = 'Los datos guardados estaban dañados. Se guardó una copia y se empezó de nuevo.';
    return estadoInicial();
  }

  function guardar() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      guardadoOk = true;
    } catch (e) {
      guardadoOk = false;
    }
    $('#storageBanner').hidden = guardadoOk;
    return guardadoOk;
  }

  // Copia única de lo que había antes de esta versión, por las dudas.
  try {
    const previo = localStorage.getItem(STORAGE_KEY);
    if (previo && !localStorage.getItem(`${STORAGE_KEY}.antes_v2`)) localStorage.setItem(`${STORAGE_KEY}.antes_v2`, previo);
  } catch (e) { /* sin espacio */ }

  let state = cargar();
  const esPrimeraVez = state === null;
  if (esPrimeraVez) state = estadoInicial();

  const ui = { tab: 'inicio', mes: mesActual(), ultimoMesVisto: mesActual() };
  try {
    const t = sessionStorage.getItem('gastosJu.tab');
    if (t && TITULOS[t]) ui.tab = t;
  } catch (e) { /* no importa */ }

  // ============================================================
  // Lógica de datos
  // ============================================================
  const conceptosOrdenados = () => state.conceptos.slice().sort((a, b) => a.orden - b.orden);
  const conceptoPorId = (id) => state.conceptos.find((c) => c.id === id);
  const medioPorId = (id) => state.medios.find((m) => m.id === id);
  const nombreMedio = (id, respaldo) => { const m = id && medioPorId(id); return m ? m.nombre : (respaldo || ''); };

  function pagoDesdeConcepto(c) {
    return {
      id: uid(), conceptoId: c.id, nombre: c.nombre, categoria: c.categoria,
      montoEstimado: c.montoEstimado, vencimientoDia: c.vencimientoDia,
      medioSugeridoId: c.medioSugeridoId, alias: c.alias, orden: c.orden, ...extrasConcepto(c),
      estado: 'pendiente', montoPagado: null, medioUsadoId: null, medioUsadoNombre: null,
      fechaPago: null, nota: ''
    };
  }

  // Crea los pagos de un mes a partir de los conceptos activos.
  // Los meses pasados sin datos solo se crean si se pide explícitamente.
  function asegurarMes(clave, forzar = false) {
    if (state.meses[clave]) return true;
    if (clave < mesActual() && !forzar) return false;
    state.meses[clave] = { pagos: conceptosOrdenados().filter((c) => activoEn(c, clave)).map(pagoDesdeConcepto) };
    guardar();
    return true;
  }

  // Después de editar conceptos: actualiza solo los pagos PENDIENTES del mes actual en adelante.
  // Los pagos ya hechos y los meses anteriores no se tocan.
  function sincronizarConceptos() {
    const actual = mesActual();
    Object.keys(state.meses).forEach((clave) => {
      if (clave < actual) return;
      const mes = state.meses[clave];
      mes.pagos = mes.pagos.filter((p) => {
        if (p.estado === 'pagado') return true;
        const c = conceptoPorId(p.conceptoId);
        return c && activoEn(c, clave);
      });
      mes.pagos.forEach((p) => {
        if (p.estado === 'pagado') return;
        const c = conceptoPorId(p.conceptoId);
        Object.assign(p, {
          nombre: c.nombre, categoria: c.categoria, montoEstimado: c.montoEstimado,
          vencimientoDia: c.vencimientoDia, medioSugeridoId: c.medioSugeridoId, alias: c.alias, orden: c.orden, ...extrasConcepto(c)
        });
      });
      conceptosOrdenados().forEach((c) => {
        if (activoEn(c, clave) && !mes.pagos.some((p) => p.conceptoId === c.id)) mes.pagos.push(pagoDesdeConcepto(c));
      });
    });
  }

  function fechaVencimiento(p, clave) {
    if (!p.vencimientoDia) return null;
    return `${clave}-${pad2(Math.min(p.vencimientoDia, diasDelMes(clave)))}`;
  }

  function estadoDe(p, clave) {
    if (p.estado === 'pagado') return 'pagado';
    const v = fechaVencimiento(p, clave);
    if (!v) return 'pendiente';
    const hoy = hoyISO();
    if (v < hoy) return 'vencido';
    if (v === hoy) return 'hoy';
    return 'pendiente';
  }

  function ordenarPagos(pagos, clave) {
    const dia = (p) => (p.vencimientoDia ? Math.min(p.vencimientoDia, diasDelMes(clave)) : 99);
    return pagos.slice().sort((a, b) =>
      (a.estado === 'pagado') - (b.estado === 'pagado') ||
      dia(a) - dia(b) || a.orden - b.orden || a.nombre.localeCompare(b.nombre, 'es'));
  }

  function totales(clave) {
    const pagos = (state.meses[clave] && state.meses[clave].pagos) || [];
    const t = {
      cantidad: pagos.length, pagados: 0, pagado: 0, pendiente: 0, estimado: 0,
      cat: { consumo: { pagado: 0, pendiente: 0, estimado: 0, n: 0, np: 0 }, reserva: { pagado: 0, pendiente: 0, estimado: 0, n: 0, np: 0 } },
      porMedio: {}
    };
    pagos.forEach((p) => {
      const est = p.montoEstimado || 0;
      const c = t.cat[p.categoria] || t.cat.consumo;
      t.estimado += est; c.estimado += est; c.n += 1;
      if (p.estado === 'pagado') {
        const m = p.montoPagado || 0;
        t.pagados += 1; t.pagado += m; c.pagado += m; c.np += 1;
        const nombre = nombreMedio(p.medioUsadoId, p.medioUsadoNombre) || 'Sin medio';
        t.porMedio[nombre] = (t.porMedio[nombre] || 0) + m;
      } else {
        t.pendiente += est; c.pendiente += est;
      }
    });
    return t;
  }

  // ============================================================
  // Avisos y confirmaciones
  // ============================================================
  let toastTimer = null;
  function toast(msg, accion) {
    const el = $('#toast');
    const btn = $('#toastAction');
    $('#toastMsg').textContent = msg;
    if (accion) {
      btn.textContent = accion.texto;
      btn.hidden = false;
      btn.onclick = () => { ocultarToast(); accion.fn(); };
    } else {
      btn.hidden = true;
      btn.onclick = null;
    }
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(ocultarToast, accion ? 5000 : 2500);
  }
  function ocultarToast() { $('#toast').hidden = true; }

  function confirmar({ titulo, mensaje, ok = 'Aceptar', peligro = false }) {
    return new Promise((resolve) => {
      const d = $('#confirm');
      $('#confirmTitle').textContent = titulo;
      $('#confirmMsg').textContent = mensaje || '';
      const btnOk = $('#confirmOk');
      btnOk.textContent = ok;
      btnOk.className = 'btn ' + (peligro ? 'btn-danger' : 'btn-primary');
      d.returnValue = '';
      d.addEventListener('close', () => resolve(d.returnValue === 'ok'), { once: true });
      d.showModal();
      $('#confirmCancel').focus();
    });
  }

  async function copiar(texto) {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(texto);
        ok = true;
      }
    } catch (e) { ok = false; }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = texto;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      } catch (e) { ok = false; }
    }
    toast(ok ? 'Alias copiado' : 'No se pudo copiar. Mantené apretado el alias para copiarlo.');
  }

  // ============================================================
  // Render general
  // ============================================================
  const main = $('#main');

  function render() {
    document.querySelectorAll('.tabbar button').forEach((b) => {
      if (b.dataset.tab === ui.tab) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    $('#titulo').textContent = TITULOS[ui.tab];
    const conMes = ui.tab === 'inicio' || ui.tab === 'mes' || ui.tab === 'debitos' || ui.tab === 'hormiga';
    $('#monthNav').hidden = !conMes;
    $('#mesLabel').textContent = nombreMes(ui.mes);
    $('#irHoy').hidden = ui.mes === mesActual();

    const vistas = { inicio: vistaInicio, mes: () => vistaChecklist(false), hormiga: vistaHormiga, debitos: () => vistaChecklist(true), avisos: vistaAvisos, historial: vistaHistorial, config: vistaConfig };
    main.innerHTML = vistas[ui.tab]();
    pintarCabecera();
  }

  function irATab(tab) {
    ui.tab = tab;
    ocultarToast();
    try { sessionStorage.setItem('gastosJu.tab', tab); } catch (e) { /* no importa */ }
    render();
    window.scrollTo(0, 0);
  }

  // ---------- Listas para tildar (Fijos y Débitos) ----------
  const PRESET_DEBITOS = [
    ['Internet', 30000, 'servicios', /internet/i],
    ['Seguro de camioneta', 90000, 'transporte', /seguro/i],
    ['CIMA obra social', 50000, 'salud', /cima/i],
    ['Spotify', 6000, 'suscripciones', /spotify/i],
    ['Mely', 6000, 'otros', /mely/i],
    ['Impuestos digitales', 3000, 'servicios', /impuestos? digital/i]
  ];

  // Se ejecuta una sola vez: después, todo lo que se edite o borre queda como está.
  function cargarDebitos() {
    if (state.presetDebitos) return;
    try {
      const previo = localStorage.getItem(STORAGE_KEY);
      if (previo) localStorage.setItem(STORAGE_KEY + '.antes_v4', previo);
    } catch (e) { /* sin espacio */ }
    PRESET_DEBITOS.forEach(([nombre, monto, rubro, patron]) => {
      const c = state.conceptos.find((x) => patron.test(x.nombre));
      if (c) {
        Object.assign(c, { debito: true, activo: true });
        if (c.montoEstimado == null) c.montoEstimado = monto;
      } else {
        state.conceptos.push({
          id: uid(), nombre, categoria: 'consumo', montoEstimado: monto, vencimientoDia: null, medioSugeridoId: null, alias: '',
          activo: true, orden: state.conceptos.reduce((m, x) => Math.max(m, x.orden), -1) + 1,
          rubro, debito: true, cuotas: null, cuotaDesde: null
        });
      }
    });
    state.presetDebitos = true;
    sincronizarConceptos();
    guardar();
  }

  const opcionesMedios = (sel, respaldo) => '<option value="">Elegir medio</option>' +
    state.medios.map((m) => `<option value="${esc(m.id)}" ${m.id === sel ? 'selected' : ''}>${esc(m.nombre)}</option>`).join('') +
    (sel && !medioPorId(sel) && respaldo ? `<option value="${esc(sel)}" selected>${esc(respaldo)}</option>` : '');
  const delTipo = (clave, debito) => pagosDe(clave).filter((p) => !!p.debito === debito)
    .sort((a, b) => (a.vencimientoDia || 99) - (b.vencimientoDia || 99) || a.orden - b.orden);

  function resumenLista(clave, debito) {
    const lista = delTipo(clave, debito);
    const hechos = lista.filter((p) => p.estado === 'pagado');
    const pagado = hechos.reduce((t, p) => t + (p.montoPagado || 0), 0);
    const porCuenta = {};
    let falta = 0;
    lista.filter((p) => p.estado !== 'pagado').forEach((p) => {
      const n = nombreMedio(p.medioSugeridoId) || 'Sin medio elegido';
      porCuenta[n] = (porCuenta[n] || 0) + (p.montoEstimado || 0);
      falta += p.montoEstimado || 0;
    });
    return `<div class="progress-head"><strong>${hechos.length} de ${lista.length} pagados</strong><span class="pend">Falta <b>${money(falta)}</b></span></div>
      <div class="bar"><span style="width:${lista.length ? (hechos.length / lista.length) * 100 : 0}%"></span></div>
      <p class="cat-sub">Pagado: ${money(pagado)}</p>
      ${debito && falta ? '<p class="cat-sub">Dejar preparado en:</p>' + Object.entries(porCuenta).map(([n, v]) => `<div class="stat"><span class="label">${esc(n)}</span><span class="value">${money(v)}</span></div>`).join('') : ''}`;
  }

  function filaCheck(p, clave, debito) {
    const pagado = p.estado === 'pagado';
    const c = conceptoPorId(p.conceptoId);
    const venc = fechaVencimiento(p, clave);
    const cuota = nroCuota(p, clave);
    const nota = [
      pagado ? 'Pagado ' + ddmm(p.fechaPago) : venc ? (estadoDe(p, clave) === 'vencido' ? 'Venció ' : 'Vence ') + ddmm(venc) : '',
      cuota ? `Cuota ${cuota}/${p.cuotas}` : '', p.categoria === 'reserva' ? 'Reserva' : ''
    ].filter(Boolean).join(' · ');
    const medio = pagado ? p.medioUsadoId : p.medioSugeridoId;
    const monto = pagado ? p.montoPagado : p.montoEstimado;
    return `<li class="check ${pagado ? 'hecho' : estadoDe(p, clave)}">
      <label class="tilde"><input type="checkbox" data-campo="pagado" data-id="${esc(p.id)}" ${pagado ? 'checked' : ''} aria-label="${esc(p.nombre)} pagado"></label>
      <div class="check-body">
        <div class="check-top"><span class="row-name">${esc(p.nombre)}</span><button type="button" class="text-btn" data-action="${c ? 'editar-concepto' : 'abrir-pago'}" data-id="${esc(c ? c.id : p.id)}">Editar</button></div>
        <div class="check-campos">
          <label class="input-money"><span>$</span><input type="text" inputmode="decimal" data-campo="monto" data-id="${esc(p.id)}" value="${esc(montoParaInput(monto))}" placeholder="Monto" aria-label="Monto de ${esc(p.nombre)}"></label>
          <select data-campo="medio" data-id="${esc(p.id)}" aria-label="Medio de pago de ${esc(p.nombre)}">${opcionesMedios(medio, p.medioUsadoNombre)}</select>
        </div>
        ${debito ? `<div class="check-dia"><label>Se debita el día <input type="number" inputmode="numeric" min="1" max="31" data-campo="dia" data-id="${esc(p.id)}" value="${p.vencimientoDia || ''}" aria-label="Día de débito de ${esc(p.nombre)}"></label>
          ${c && c.vencimientoDia ? `<a class="text-btn" href="${esc(linkCalendario(c))}" target="_blank" rel="noopener">Recordarme</a>` : ''}</div>` : ''}
        ${nota ? `<div class="row-meta">${esc(nota)}</div>` : ''}
        ${p.alias ? `<div class="check-top"><span class="alias-text">${esc(p.alias)}</span><button type="button" class="copy-btn" data-action="copiar" data-texto="${esc(p.alias)}">Copiar</button></div>` : ''}
      </div></li>`;
  }

  function vistaChecklist(debito) {
    const clave = ui.mes;
    if (!asegurarMes(clave)) {
      return `<div class="card empty-state"><p>No hay pagos cargados para ${esc(nombreMes(clave))}.</p>
        <button type="button" class="btn btn-primary" data-action="generar-mes">Generar pagos de este mes</button></div>`;
    }
    const lista = delTipo(clave, debito);
    return `<section class="card" id="resumenLista" data-debito="${debito ? 1 : ''}">${resumenLista(clave, debito)}</section>
      <ul class="list" style="margin-top:12px">${lista.map((p) => filaCheck(p, clave, debito)).join('') || '<li class="card empty-state">Todavía no hay nada en esta lista.</li>'}</ul>
      ${clave >= mesActual() ? `<h2 class="section-title">Agregar ${debito ? 'un débito' : 'un gasto fijo'}</h2>
      <form class="card" id="formRapido" autocomplete="off" data-debito="${debito ? 1 : ''}">
        <div class="field"><label for="rNombre">Nombre</label><input type="text" id="rNombre" maxlength="60" placeholder="${debito ? 'Ej.: Netflix' : 'Ej.: Alquiler'}"></div>
        <div class="field"><label for="rMonto">Monto</label><div class="input-money"><span>$</span><input type="text" id="rMonto" inputmode="decimal" placeholder="0"></div></div>
        <div class="field"><label for="rMedio">Medio de pago</label><select id="rMedio">${opcionesMedios('')}</select></div>
        <button type="submit" class="btn btn-primary btn-block">+ Agregar a la lista</button>
      </form>` : ''}
      <button type="button" class="btn btn-secondary btn-block" style="margin-top:12px" data-action="ir" data-tab="config">Editar mis medios de pago</button>`;
  }

  // Guarda lo que se cambia en la lista. De este mes en adelante también actualiza el concepto.
  function cambiarEnLista(el) {
    const clave = ui.mes;
    const p = buscarPago(el.dataset.id);
    if (!p) return;
    const c = conceptoPorId(p.conceptoId);
    const futuro = c && clave >= mesActual();
    const campo = el.dataset.campo;
    if (campo === 'pagado') {
      if (el.checked) {
        if (p.montoEstimado == null) {
          el.checked = false;
          toast('Primero poné el monto');
          el.closest('li').querySelector('[data-campo="monto"]').focus();
          return;
        }
        const id = p.medioSugeridoId;
        Object.assign(p, { estado: 'pagado', montoPagado: p.montoEstimado, medioUsadoId: id, medioUsadoNombre: id ? nombreMedio(id) : null, fechaPago: hoyISO() });
      } else {
        Object.assign(p, { estado: 'pendiente', montoPagado: null, medioUsadoId: null, medioUsadoNombre: null, fechaPago: null });
        sincronizarConceptos();
      }
      guardar();
      render();
      return;
    }
    if (campo === 'monto') {
      const n = parseMonto(el.value);
      if (Number.isNaN(n)) { toast('Ese monto no es válido'); return; }
      if (p.estado === 'pagado') { if (n === null) return; p.montoPagado = n; }
      p.montoEstimado = n;
      if (futuro) c.montoEstimado = n;
    } else if (campo === 'medio') {
      const id = el.value || null;
      if (p.estado === 'pagado') Object.assign(p, { medioUsadoId: id, medioUsadoNombre: id ? nombreMedio(id) : null });
      p.medioSugeridoId = id;
      if (futuro) c.medioSugeridoId = id;
    } else if (campo === 'dia') {
      p.vencimientoDia = diaOrNull(el.value);
      if (futuro) c.vencimientoDia = p.vencimientoDia;
    }
    if (futuro) sincronizarConceptos();
    guardar();
    // Sin redibujar la lista, para no perder el lugar mientras se carga.
    const res = $('#resumenLista');
    res.innerHTML = resumenLista(clave, !!res.dataset.debito);
    pintarCabecera();
  }

  document.addEventListener('change', (e) => { if (e.target.dataset && e.target.dataset.campo) cambiarEnLista(e.target); });

  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'formRapido') return;
    e.preventDefault();
    const debito = !!e.target.dataset.debito;
    const nombre = $('#rNombre').value.trim();
    const monto = parseMonto($('#rMonto').value);
    if (!nombre) { toast('Poné un nombre'); return; }
    if (Number.isNaN(monto)) { toast('Ese monto no es válido'); return; }
    state.conceptos.push({
      id: uid(), nombre, categoria: 'consumo', montoEstimado: monto, vencimientoDia: null, medioSugeridoId: $('#rMedio').value || null, alias: '',
      activo: true, orden: state.conceptos.reduce((m, x) => Math.max(m, x.orden), -1) + 1,
      ...extrasConcepto({ nombre, debito })
    });
    sincronizarConceptos();
    guardar();
    render();
    toast('Agregado a la lista');
  });

  // ---------- Historial ----------
  function vistaHistorial() {
    const actual = mesActual();
    // Los meses futuros solo aparecen si ya tienen algún pago hecho.
    const claves = Object.keys(state.meses)
      .filter((k) => k <= actual || state.meses[k].pagos.some((p) => p.estado === 'pagado'))
      .sort().reverse();
    if (!claves.length) return '<div class="card empty-state"><p>Todavía no hay meses guardados.</p></div>';
    return `<p class="cat-sub" style="margin:0 4px 12px">Tocá un mes para ver sus pagos.</p><ul class="list">${claves.map((k) => {
      const t = totales(k);
      const etiqueta = k === actual ? ' <span class="badge ok">Este mes</span>' : k > actual ? ' <span class="badge">Próximo</span>' : '';
      return `<li><button type="button" class="hist-btn" data-action="abrir-mes" data-mes="${k}">
        <span class="hist-body">
          <span class="hist-name">${esc(nombreMes(k))}${etiqueta}</span>
          <span class="hist-meta" style="display:block">${t.pagados} de ${t.cantidad} pagados</span>
        </span>
        <span class="hist-amount">${money(t.pagado)}<small>pagado</small></span>
        ${ICON.chev}
      </button></li>`;
    }).join('')}</ul>`;
  }

  // ---------- Configuración ----------
  function vistaConfig() {
    const lista = (cat) => {
      const items = conceptosOrdenados().filter((c) => c.categoria === cat);
      if (!items.length) return '<ul class="cfg-list"><li class="empty">No hay conceptos en esta categoría.</li></ul>';
      return `<ul class="cfg-list">${items.map((c, i) => {
        const meta = [
          c.montoEstimado != null ? money(c.montoEstimado) : 'Sin monto',
          c.vencimientoDia ? `día ${c.vencimientoDia}` : null,
          nombreMedio(c.medioSugeridoId) || null,
          c.alias ? `alias ${c.alias}` : null
        ].filter(Boolean).join(' · ');
        return `<li class="cfg-row ${c.activo ? '' : 'inactivo'}">
          <button type="button" class="cfg-main" data-action="editar-concepto" data-id="${esc(c.id)}">
            <span class="cfg-name">${esc(c.nombre)}${c.activo ? '' : ' <span class="badge">Inactivo</span>'}</span>
            <span class="cfg-meta">${esc(meta)}</span>
          </button>
          <span class="cfg-actions">
            <button type="button" class="icon-btn small" data-action="subir" data-id="${esc(c.id)}" aria-label="Subir ${esc(c.nombre)}" ${i === 0 ? 'disabled' : ''}>${ICON.arriba}</button>
            <button type="button" class="icon-btn small" data-action="bajar" data-id="${esc(c.id)}" aria-label="Bajar ${esc(c.nombre)}" ${i === items.length - 1 ? 'disabled' : ''}>${ICON.abajo}</button>
            <label class="switch" title="Activo">
              <input type="checkbox" role="switch" data-change="toggle-activo" data-id="${esc(c.id)}" ${c.activo ? 'checked' : ''} aria-label="${esc(c.nombre)} activo">
              <span class="track"></span>
            </label>
          </span>
        </li>`;
      }).join('')}</ul>`;
    };

    const medios = state.medios.length
      ? state.medios.map((m) => `<li class="cfg-row">
          <span class="cfg-main" style="min-height:52px"><span class="cfg-name">${esc(m.nombre)}</span></span>
          <span class="cfg-actions">
            <button type="button" class="text-btn" data-action="editar-medio" data-id="${esc(m.id)}">Editar</button>
            <button type="button" class="text-btn danger" data-action="borrar-medio" data-id="${esc(m.id)}">Borrar</button>
          </span>
        </li>`).join('')
      : '<li class="empty">No hay medios de pago.</li>';

    return `<div class="notice">${ICON.info}<span>Tus datos se guardan solo en este teléfono. Exportá un respaldo cada tanto.</span></div>
      <div class="stack" style="margin-top:12px">
        <button type="button" class="btn btn-secondary btn-block" data-action="ir" data-tab="historial">Ver historial de meses</button>
        <button type="button" class="btn btn-secondary btn-block" data-action="nuevo-ingreso">+ Cargar un ingreso</button>
        <button type="button" class="btn btn-secondary btn-block" data-action="tope">Tope de gastos hormiga</button>
      </div>

      <h2 class="section-title">Conceptos · Consumo</h2>
      ${lista('consumo')}
      <h2 class="section-title">Conceptos · Reserva/Ahorro</h2>
      ${lista('reserva')}
      <button type="button" class="btn btn-primary btn-block" style="margin-top:12px" data-action="nuevo-concepto">+ Agregar concepto</button>
      <p class="cat-sub" style="margin:8px 4px 0">Los cambios en un concepto se aplican a los pagos pendientes de este mes en adelante. Los pagos ya hechos y los meses anteriores no cambian.</p>

      <h2 class="section-title">Medios de pago</h2>
      <ul class="cfg-list">${medios}</ul>
      <form class="add-row" id="formMedio" autocomplete="off">
        <input type="text" id="nuevoMedio" placeholder="Nuevo medio de pago" aria-label="Nuevo medio de pago" maxlength="40">
        <button type="submit" class="btn btn-primary">Agregar</button>
      </form>

      <h2 class="section-title">Respaldo</h2>
      <div class="stack">
        <button type="button" class="btn btn-secondary btn-block" data-action="exportar-json">Exportar respaldo (JSON)</button>
        <button type="button" class="btn btn-secondary btn-block" data-action="exportar-csv">Exportar para Excel (CSV)</button>
        <button type="button" class="btn btn-secondary btn-block" data-action="importar-json">Importar respaldo (JSON)</button>
      </div>

      <p class="about">Control de gastos Ju · ${state.conceptos.length} conceptos · ${(() => { const n = Object.keys(state.meses).length; return n === 1 ? '1 mes guardado' : `${n} meses guardados`; })()}</p>`;
  }

  // ============================================================
  // Panel inferior (sheet)
  // ============================================================
  const sheet = $('#sheet');

  function abrirSheet(titulo, sub, cuerpo) {
    sheet.innerHTML = `<div class="sheet-head">
        <h2 id="sheetTitle">${esc(titulo)}</h2>
        ${sub ? `<div class="sub">${sub}</div>` : ''}
        <button type="button" class="icon-btn small sheet-close" data-action="cerrar-sheet" aria-label="Cerrar">${ICON.cerrar}</button>
      </div>
      <div class="sheet-body">${cuerpo}</div>`;
    if (!sheet.open) sheet.showModal();
    const body = $('.sheet-body', sheet);
    body.scrollTop = 0;
  }
  function cerrarSheet() { if (sheet.open) sheet.close(); }

  sheet.addEventListener('click', (e) => { if (e.target === sheet) cerrarSheet(); });

  const chipsHTML = (nombre, opciones, seleccion) => `<div class="chips" role="radiogroup" data-grupo="${nombre}">
      ${opciones.map((o) => `<button type="button" class="chip ${o.clase || ''}" role="radio" data-action="chip" data-valor="${esc(o.valor)}" aria-checked="${o.valor === seleccion}">${esc(o.texto)}</button>`).join('')}
    </div>`;

  const valorChip = (form, grupo) => {
    const el = form.querySelector(`[data-grupo="${grupo}"] [aria-checked="true"]`);
    return el ? el.dataset.valor : null;
  };

  // ---------- Marcar como pagado ----------
  function buscarPago(id) {
    const mes = state.meses[ui.mes];
    return mes ? mes.pagos.find((p) => p.id === id) : null;
  }

  function abrirPago(id) {
    const p = buscarPago(id);
    if (!p) return;
    const clave = ui.mes;
    const pagado = p.estado === 'pagado';
    const est = estadoDe(p, clave);
    const venc = fechaVencimiento(p, clave);

    const sub = [
      CATEGORIAS[p.categoria],
      venc ? (est === 'vencido' ? `venció el ${ddmm(venc)}` : `vence el ${ddmm(venc)}`) : null,
      p.montoEstimado != null ? `estimado ${money(p.montoEstimado)}` : null
    ].filter(Boolean).map(esc).join(' · ');

    const monto = pagado ? p.montoPagado : p.montoEstimado;
    const medioSel = pagado ? p.medioUsadoId : p.medioSugeridoId;
    const opcionesMedio = state.medios.map((m) => ({ valor: m.id, texto: m.nombre }));
    // Si el medio usado se borró, se muestra igual para no perder el dato.
    if (pagado && p.medioUsadoId && !medioPorId(p.medioUsadoId) && p.medioUsadoNombre) {
      opcionesMedio.push({ valor: p.medioUsadoId, texto: p.medioUsadoNombre });
    }

    const alias = p.alias
      ? `<div class="sheet-alias"><span class="alias-text">${esc(p.alias)}</span><button type="button" class="copy-btn" data-action="copiar" data-texto="${esc(p.alias)}">Copiar</button></div>`
      : '';

    abrirSheet(p.nombre, sub, `${alias}
      <form id="formPago" novalidate autocomplete="off">
        ${pagado ? `<p class="sheet-note"><span class="badge ok">Pagado el ${esc(fechaLarga(p.fechaPago))}</span></p>` : ''}
        <div class="field" id="campoMonto">
          <label for="pMonto">Monto pagado</label>
          <div class="input-money"><span>$</span><input type="text" id="pMonto" inputmode="decimal" value="${esc(montoParaInput(monto))}" placeholder="0,00"></div>
          <span class="error" id="errMonto" hidden>Ingresá un monto válido, por ejemplo 12.345,67</span>
        </div>
        <div class="field">
          <span class="label">Medio de pago</span>
          ${opcionesMedio.length ? chipsHTML('medio', opcionesMedio, medioSel) : '<span class="hint">No hay medios de pago. Agregalos en Configuración.</span>'}
        </div>
        <div class="field">
          <label for="pFecha">Fecha de pago</label>
          <input type="date" id="pFecha" value="${esc(pagado && p.fechaPago ? p.fechaPago : hoyISO())}">
        </div>
        <div class="field">
          <label for="pNota">Nota (opcional)</label>
          <textarea id="pNota" rows="2" maxlength="300" placeholder="Ej.: pagué con recargo">${esc(p.nota)}</textarea>
        </div>
        <div class="stack">
          <button type="submit" class="btn btn-primary btn-block">${pagado ? 'Guardar cambios' : 'Marcar como pagado'}</button>
          ${pagado ? '<button type="button" class="btn btn-danger-outline btn-block" data-action="deshacer-pago">Deshacer pago</button>' : ''}
          <button type="button" class="btn btn-secondary btn-block" data-action="cerrar-sheet">Cancelar</button>
        </div>
      </form>`);

    const form = $('#formPago');
    form.dataset.id = p.id;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const n = parseMonto($('#pMonto').value);
      if (n === null || isNaN(n)) {
        $('#campoMonto').classList.add('invalid');
        $('#errMonto').hidden = false;
        $('#pMonto').focus();
        return;
      }
      const fecha = esFecha($('#pFecha').value) ? $('#pFecha').value : hoyISO();
      const medioId = valorChip(form, 'medio');
      const antes = { ...p };
      Object.assign(p, {
        estado: 'pagado',
        montoPagado: n,
        medioUsadoId: medioId,
        medioUsadoNombre: medioId ? nombreMedio(medioId, p.medioUsadoNombre) : null,
        fechaPago: fecha,
        nota: $('#pNota').value.trim()
      });
      guardar();
      cerrarSheet();
      render();
      if (antes.estado !== 'pagado') {
        toast(`${p.nombre}: pagado`, { texto: 'Deshacer', fn: () => { Object.assign(p, antes); guardar(); render(); } });
      } else {
        toast('Cambios guardados');
      }
    });
  }

  async function deshacerPago(id) {
    const p = buscarPago(id);
    if (!p) return;
    const ok = await confirmar({
      titulo: '¿Deshacer el pago?',
      mensaje: `${p.nombre} vuelve a quedar pendiente y se borran el monto pagado, el medio, la fecha y la nota.`,
      ok: 'Deshacer pago',
      peligro: true
    });
    if (!ok) return;
    Object.assign(p, { estado: 'pendiente', montoPagado: null, medioUsadoId: null, medioUsadoNombre: null, fechaPago: null, nota: '' });
    // Si el mes es actual o futuro, vuelve a tomar los datos del concepto.
    sincronizarConceptos();
    guardar();
    cerrarSheet();
    render();
    toast(`${p.nombre}: pendiente otra vez`);
  }

  // ---------- Conceptos ----------
  function abrirConcepto(id) {
    const c = id ? conceptoPorId(id) : null;
    const nuevo = !c;
    const d = c || { nombre: '', categoria: 'consumo', montoEstimado: null, vencimientoDia: null, medioSugeridoId: null, alias: '', activo: true, debito: ui.tab === 'debitos', rubro: '', cuotas: null, cuotaDesde: null };
    const opcionesMedio = [{ valor: '', texto: 'Ninguno' }].concat(state.medios.map((m) => ({ valor: m.id, texto: m.nombre })));

    abrirSheet(nuevo ? 'Nuevo concepto' : 'Editar concepto', nuevo ? '' : esc(c.nombre), `
      <form id="formConcepto" novalidate autocomplete="off">
        <div class="field" id="campoNombre">
          <label for="cNombre">Nombre</label>
          <input type="text" id="cNombre" value="${esc(d.nombre)}" maxlength="60" placeholder="Ej.: Internet">
          <span class="error" id="errNombre" hidden>Poné un nombre.</span>
        </div>
        <div class="field">
          <span class="label">Categoría</span>
          ${chipsHTML('categoria', [
            { valor: 'consumo', texto: 'Consumo' },
            { valor: 'reserva', texto: 'Reserva/Ahorro', clase: 'cat-reserva' }
          ], d.categoria)}
        </div>
        <div class="field" id="campoEstimado">
          <label for="cMonto">Monto estimado (opcional)</label>
          <div class="input-money"><span>$</span><input type="text" id="cMonto" inputmode="decimal" value="${esc(montoParaInput(d.montoEstimado))}" placeholder="0,00"></div>
          <span class="error" id="errEstimado" hidden>Ingresá un monto válido, por ejemplo 12.345,67</span>
        </div>
        <div class="field">
          <label for="cRubro">Rubro (color en el gráfico)</label>
          <select id="cRubro"><option value="">Automático según el nombre</option>${opcionesRubro(d.rubro)}</select>
        </div>
        <div class="toggle-line">
          <span class="label">Se paga por débito automático</span>
          <label class="switch"><input type="checkbox" role="switch" id="cDebito" ${d.debito ? 'checked' : ''} aria-label="Débito automático"><span class="track"></span></label>
        </div>
        <div class="field">
          <label for="cCuotas">Si es en cuotas: total de cuotas</label>
          <input type="number" id="cCuotas" inputmode="numeric" min="1" max="120" value="${esc(d.cuotas || '')}" placeholder="Dejalo vacío si no">
        </div>
        <div class="field">
          <label for="cCuotaNro">Cuota que pagás este mes</label>
          <input type="number" id="cCuotaNro" inputmode="numeric" min="1" max="120" value="${esc(d.cuotas ? nroCuota(d, mesActual()) : '')}" placeholder="Ej.: 3">
        </div>
        <div class="field" id="campoDia">
          <label for="cDia">Día de vencimiento o de débito (opcional)</label>
          <input type="number" id="cDia" inputmode="numeric" min="1" max="31" value="${esc(d.vencimientoDia || '')}" placeholder="1 a 31">
          <span class="hint">Si el mes tiene menos días, vence el último día.</span>
          <span class="error" id="errDia" hidden>Tiene que ser un número del 1 al 31.</span>
        </div>
        <div class="field">
          <span class="label">Medio de pago sugerido (opcional)</span>
          ${chipsHTML('medio', opcionesMedio, d.medioSugeridoId || '')}
        </div>
        <div class="field">
          <label for="cAlias">Alias o CBU para transferir (opcional)</label>
          <input type="text" id="cAlias" value="${esc(d.alias)}" maxlength="60" autocapitalize="off" spellcheck="false" placeholder="Ej.: mi.alias.mp">
        </div>
        <div class="toggle-line">
          <span class="label">Activo</span>
          <label class="switch"><input type="checkbox" role="switch" id="cActivo" ${d.activo ? 'checked' : ''} aria-label="Activo"><span class="track"></span></label>
        </div>
        <p class="sheet-note">Los cambios se aplican a los pagos pendientes de este mes en adelante. Los pagos ya hechos y los meses anteriores no cambian.</p>
        <div class="stack">
          <button type="submit" class="btn btn-primary btn-block">${nuevo ? 'Agregar concepto' : 'Guardar cambios'}</button>
          ${nuevo ? '' : '<button type="button" class="btn btn-danger-outline btn-block" data-action="borrar-concepto">Eliminar concepto</button>'}
          <button type="button" class="btn btn-secondary btn-block" data-action="cerrar-sheet">Cancelar</button>
        </div>
      </form>`);

    const form = $('#formConcepto');
    form.dataset.id = c ? c.id : '';
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let ok = true;
      const nombre = $('#cNombre').value.trim();
      const monto = parseMonto($('#cMonto').value);
      const diaTxt = $('#cDia').value.trim();
      const dia = diaTxt ? Number(diaTxt) : null;

      const marcar = (campo, err, mal) => { $(campo).classList.toggle('invalid', mal); $(err).hidden = !mal; if (mal) ok = false; };
      marcar('#campoNombre', '#errNombre', !nombre);
      marcar('#campoEstimado', '#errEstimado', monto !== null && isNaN(monto));
      marcar('#campoDia', '#errDia', dia !== null && !(Number.isInteger(dia) && dia >= 1 && dia <= 31));
      if (!ok) { const inv = form.querySelector('.invalid input'); if (inv) inv.focus(); return; }

      const datos = {
        nombre,
        categoria: valorChip(form, 'categoria') || 'consumo',
        montoEstimado: monto,
        vencimientoDia: dia,
        medioSugeridoId: valorChip(form, 'medio') || null,
        alias: $('#cAlias').value.trim(),
        activo: $('#cActivo').checked
      };
      const total = Math.floor(Number($('#cCuotas').value)) || 0;
      const nro = Math.floor(Number($('#cCuotaNro').value)) || 1;
      Object.assign(datos, extrasConcepto({
        nombre, categoria: datos.categoria, rubro: $('#cRubro').value, debito: $('#cDebito').checked,
        cuotas: total, cuotaDesde: total > 0 ? sumarMeses(mesActual(), 1 - nro) : null
      }));
      if (nuevo) {
        const orden = state.conceptos.reduce((m, x) => Math.max(m, x.orden), -1) + 1;
        state.conceptos.push({ id: uid(), orden, ...datos });
      } else {
        Object.assign(c, datos);
      }
      sincronizarConceptos();
      guardar();
      cerrarSheet();
      render();
      toast(nuevo ? 'Concepto agregado' : 'Concepto guardado');
    });
  }

  async function borrarConcepto(id) {
    const c = conceptoPorId(id);
    if (!c) return;
    const ok = await confirmar({
      titulo: `¿Eliminar "${c.nombre}"?`,
      mensaje: 'Deja de aparecer en los meses nuevos y se quita de los pendientes de este mes en adelante. Los pagos ya hechos se conservan en el historial.\n\nSi solo querés pausarlo, desactivalo en lugar de eliminarlo.',
      ok: 'Eliminar',
      peligro: true
    });
    if (!ok) return;
    state.conceptos = state.conceptos.filter((x) => x.id !== id);
    sincronizarConceptos();
    guardar();
    cerrarSheet();
    render();
    toast('Concepto eliminado');
  }

  function moverConcepto(id, dir) {
    const c = conceptoPorId(id);
    if (!c) return;
    const grupo = conceptosOrdenados().filter((x) => x.categoria === c.categoria);
    const i = grupo.findIndex((x) => x.id === id);
    const j = i + dir;
    if (j < 0 || j >= grupo.length) return;
    const otro = grupo[j];
    [c.orden, otro.orden] = [otro.orden, c.orden];
    sincronizarConceptos();
    guardar();
    render();
    // Mantiene el foco en el mismo botón para poder seguir moviendo.
    const btn = main.querySelector(`[data-action="${dir < 0 ? 'subir' : 'bajar'}"][data-id="${CSS.escape(id)}"]`);
    if (btn && !btn.disabled) btn.focus();
  }

  function toggleActivo(id, activo) {
    const c = conceptoPorId(id);
    if (!c) return;
    c.activo = activo;
    sincronizarConceptos();
    guardar();
    render();
    toast(activo ? `${c.nombre}: activo` : `${c.nombre}: desactivado`);
  }

  // ---------- Medios de pago ----------
  const medioRepetido = (nombre, exceptoId) =>
    state.medios.some((m) => m.id !== exceptoId && m.nombre.toLocaleLowerCase('es') === nombre.toLocaleLowerCase('es'));

  function agregarMedio(nombre) {
    nombre = nombre.trim();
    if (!nombre) return false;
    if (medioRepetido(nombre)) { toast('Ese medio de pago ya existe'); return false; }
    state.medios.push({ id: uid(), nombre });
    guardar();
    render();
    toast('Medio de pago agregado');
    return true;
  }

  function editarMedio(id) {
    const m = medioPorId(id);
    if (!m) return;
    abrirSheet('Editar medio de pago', '', `
      <form id="formMedioEdit" novalidate autocomplete="off">
        <div class="field" id="campoMedio">
          <label for="mNombre">Nombre</label>
          <input type="text" id="mNombre" value="${esc(m.nombre)}" maxlength="40">
          <span class="error" id="errMedio" hidden></span>
        </div>
        <div class="field"><label for="mCierre">Si es tarjeta: día de cierre</label><input type="number" id="mCierre" inputmode="numeric" min="1" max="31" value="${esc(m.cierreDia || '')}"></div>
        <div class="field"><label for="mVenc">Día de vencimiento del resumen</label><input type="number" id="mVenc" inputmode="numeric" min="1" max="31" value="${esc(m.vencDia || '')}"></div>
        <div class="stack">
          <button type="submit" class="btn btn-primary btn-block">Guardar</button>
          <button type="button" class="btn btn-secondary btn-block" data-action="cerrar-sheet">Cancelar</button>
        </div>
      </form>`);
    $('#formMedioEdit').addEventListener('submit', (e) => {
      e.preventDefault();
      const nombre = $('#mNombre').value.trim();
      const err = !nombre ? 'Poné un nombre.' : medioRepetido(nombre, id) ? 'Ese medio de pago ya existe.' : '';
      $('#campoMedio').classList.toggle('invalid', !!err);
      $('#errMedio').textContent = err;
      $('#errMedio').hidden = !err;
      if (err) return;
      m.nombre = nombre;
      m.cierreDia = diaOrNull($('#mCierre').value);
      m.vencDia = diaOrNull($('#mVenc').value);
      guardar();
      cerrarSheet();
      render();
      toast('Medio de pago guardado');
    });
  }

  async function borrarMedio(id) {
    const m = medioPorId(id);
    if (!m) return;
    const usos = state.conceptos.filter((c) => c.medioSugeridoId === id).length;
    const ok = await confirmar({
      titulo: `¿Borrar "${m.nombre}"?`,
      mensaje: (usos ? `Es el medio sugerido de ${usos} concepto${usos === 1 ? '' : 's'}; van a quedar sin medio sugerido.\n\n` : '') +
        'Los pagos ya hechos con este medio conservan el nombre en el historial.',
      ok: 'Borrar',
      peligro: true
    });
    if (!ok) return;
    // Guarda el nombre en los pagos hechos para que el historial no lo pierda.
    Object.values(state.meses).forEach((mes) => mes.pagos.forEach((p) => {
      if (p.medioUsadoId === id) p.medioUsadoNombre = m.nombre;
    }));
    state.conceptos.forEach((c) => { if (c.medioSugeridoId === id) c.medioSugeridoId = null; });
    state.medios = state.medios.filter((x) => x.id !== id);
    sincronizarConceptos();
    guardar();
    render();
    toast('Medio de pago borrado');
  }

  // ============================================================
  // Exportar e importar
  // ============================================================
  const esIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  async function descargar(nombre, contenido, tipo) {
    const blob = new Blob([contenido], { type: tipo });
    // En iPhone, compartir funciona mejor que descargar (permite guardar en Archivos).
    if (esIOS() && typeof File === 'function' && navigator.canShare) {
      try {
        const archivo = new File([blob], nombre, { type: tipo });
        if (navigator.canShare({ files: [archivo] })) {
          await navigator.share({ files: [archivo], title: nombre });
          return;
        }
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    try {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = nombre;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      toast('Archivo descargado');
    } catch (e) {
      toast('No se pudo exportar el archivo');
    }
  }

  function exportarJSON() {
    const datos = { app: 'Control de gastos Ju', exportado: new Date().toISOString(), ...state };
    descargar(`gastos-ju-respaldo-${hoyISO()}.json`, JSON.stringify(datos, null, 2), 'application/json');
  }

  function exportarCSV() {
    const celda = (v) => {
      const s = String(v == null ? '' : v);
      return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const num = (n) => (n == null ? '' : Number(n).toFixed(2).replace('.', ','));
    const filas = [['Mes', 'Concepto', 'Categoría', 'Monto estimado', 'Estado', 'Monto pagado', 'Medio de pago', 'Fecha de pago', 'Vencimiento', 'Alias', 'Nota']];
    Object.keys(state.meses).sort().forEach((k) => {
      ordenarPagos(state.meses[k].pagos, k).forEach((p) => {
        filas.push([
          k, p.nombre, CATEGORIAS[p.categoria], num(p.montoEstimado),
          p.estado === 'pagado' ? 'Pagado' : 'Pendiente',
          num(p.montoPagado), nombreMedio(p.medioUsadoId, p.medioUsadoNombre),
          fechaLarga(p.fechaPago), fechaLarga(fechaVencimiento(p, k)), p.alias, p.nota
        ]);
      });
    });
    // Punto y coma y coma decimal: así lo abre bien Excel configurado en español.
    const csv = '﻿' + filas.map((f) => f.map(celda).join(';')).join('\r\n');
    state.hormiga.forEach((g) => filas.push([g.fecha.slice(0, 7), 'Gasto hormiga', RUBROS[g.rubro][0], '', 'Pagado', num(g.monto), nombreMedio(g.medioId, g.medioNombre), fechaLarga(g.fecha), '', '', g.nota]));
    state.ingresos.forEach((g) => filas.push([g.fecha.slice(0, 7), g.nombre, 'Ingreso', '', 'Cobrado', num(g.monto), '', fechaLarga(g.fecha), '', '', '']));
    descargar(`gastos-ju-${hoyISO()}.csv`, csv, 'text/csv;charset=utf-8');
  }

  async function importarArchivo(file) {
    let texto;
    try {
      texto = await file.text();
    } catch (e) {
      toast('No se pudo leer el archivo');
      return;
    }
    let d;
    try { d = JSON.parse(texto); } catch (e) { d = null; }
    if (!esEstadoValido(d)) {
      await confirmar({ titulo: 'Archivo no válido', mensaje: 'Ese archivo no es un respaldo de Control de gastos Ju.', ok: 'Entendido' });
      return;
    }
    const nuevo = normalizar(d);
    const ok = await confirmar({
      titulo: '¿Importar respaldo?',
      mensaje: `El respaldo tiene ${nuevo.conceptos.length} conceptos, ${nuevo.medios.length} medios de pago y ${Object.keys(nuevo.meses).length} meses.\n\nVa a REEMPLAZAR todos los datos actuales de este teléfono. Si querés conservarlos, exportá un respaldo antes.`,
      ok: 'Reemplazar datos',
      peligro: true
    });
    if (!ok) return;
    state = nuevo;
    cargarDebitos();
    if (!guardar()) { toast('No se pudo guardar el respaldo importado'); return; }
    ui.mes = mesActual();
    render();
    toast('Respaldo importado');
  }

  // ============================================================
  // Secciones nuevas: Inicio, Hormiga, Débitos y Avisos
  // ============================================================
  const opcionesRubro = (sel) => Object.entries(RUBROS).map(([k, r]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${r[0]}</option>`).join('');
  const icoRubro = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${RUBROS[k][2]}"/></svg>`;
  const corto = (n) => '$ ' + Math.round(n).toLocaleString('es-AR');
  const suma = (l) => l.reduce((t, x) => t + x.monto, 0);
  const diasHasta = (iso) => Math.round((new Date(iso + 'T12:00') - new Date(hoyISO() + 'T12:00')) / 864e5);
  const cuando = (n) => (n < 0 ? `venció hace ${-n} día${n === -1 ? '' : 's'}` : n === 0 ? 'hoy' : n === 1 ? 'mañana' : `en ${n} días`);
  const hormigaDe = (clave) => state.hormiga.filter((g) => g.fecha.startsWith(clave));
  const ingresosDe = (clave) => state.ingresos.filter((g) => g.fecha.startsWith(clave));
  const pagosDe = (clave) => (state.meses[clave] ? state.meses[clave].pagos
    : clave >= mesActual() ? conceptosOrdenados().filter((c) => activoEn(c, clave)).map(pagoDesdeConcepto) : []);

  // Todo lo que se gasta en el mes: fijos (pagado o estimado) + hormiga.
  function gastosDe(clave) {
    const fijos = pagosDe(clave).map((p) => ({
      rubro: p.rubro || 'otros',
      monto: (p.estado === 'pagado' ? p.montoPagado : p.montoEstimado) || 0,
      fecha: p.estado === 'pagado' && p.fechaPago && p.fechaPago.startsWith(clave) ? p.fechaPago : null
    }));
    return fijos.concat(hormigaDe(clave));
  }

  function pintarCabecera() {
    const gasto = suma(gastosDe(ui.mes));
    $('#headGasto').textContent = corto(gasto);
    const n = avisosActuales().length;
    $('#badge').textContent = n;
    $('#badge').hidden = !n;
  }

  // ---------- Inicio ----------
  function vistaInicio() {
    const clave = ui.mes;
    asegurarMes(clave);
    const gastos = gastosDe(clave);
    const total = suma(gastos);
    const ingreso = suma(ingresosDe(clave));
    const porRubro = {};
    gastos.forEach((g) => { porRubro[g.rubro] = (porRubro[g.rubro] || 0) + g.monto; });

    let desde = 0;
    const arcos = Object.keys(RUBROS).filter((k) => porRubro[k] > 0).map((k) => {
      const pct = (porRubro[k] / total) * 100;
      const arco = `<circle cx="21" cy="21" r="15.9155" pathLength="100" stroke="${RUBROS[k][1]}" stroke-dasharray="${Math.max(pct - .6, .4)} ${100 - Math.max(pct - .6, .4)}" stroke-dashoffset="${-desde}"/>`;
      desde += pct;
      return arco;
    }).join('');

    const botones = Object.entries(RUBROS).map(([k, r], i) => `<button type="button" class="rubro r${i} ${porRubro[k] ? '' : 'vacio'}" data-action="detalle" data-rubro="${k}" style="--c:${r[1]}">
      <span class="rn">${r[0]}</span><span class="rc">${icoRubro(k)}</span><span class="rm">${corto(porRubro[k] || 0)}</span></button>`).join('');

    // Barras por día: lo que efectivamente salió.
    const dias = Array.from({ length: diasDelMes(clave) }, () => ({}));
    gastos.filter((g) => g.fecha).forEach((g) => { const d = dias[Number(g.fecha.slice(8)) - 1]; d[g.rubro] = (d[g.rubro] || 0) + g.monto; });
    const totDia = dias.map((d) => Object.values(d).reduce((a, b) => a + b, 0));
    const max = Math.max(1, ...totDia);
    const barras = dias.map((d, i) => `<div class="dia" title="Día ${i + 1}: ${corto(totDia[i])}">${Object.entries(d).map(([k, v]) => `<i style="height:${(v / max) * 100}%;background:${RUBROS[k][1]}"></i>`).join('')}</div>`).join('');
    const salio = totDia.reduce((a, b) => a + b, 0);
    const corridos = clave === mesActual() ? Number(hoyISO().slice(8)) : diasDelMes(clave);
    const hoyTot = clave === mesActual() ? totDia[corridos - 1] : 0;
    const semana = gastos.filter((g) => g.fecha && diasHasta(g.fecha) <= 0 && diasHasta(g.fecha) > -7).reduce((a, g) => a + g.monto, 0);

    const lista = Object.entries(porRubro).filter((e) => e[1] > 0).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<li data-action="detalle" data-rubro="${k}" style="--c:${RUBROS[k][1]}">
      <span class="rc">${icoRubro(k)}</span><div><div class="top"><span>${RUBROS[k][0]}</span><b>${money(v)}</b></div>
      <div class="linea"><span style="width:${(v / total) * 100}%"></span><em>${Math.round((v / total) * 100)}%</em></div></div></li>`).join('');

    const previo = suma(gastosDe(sumarMeses(clave, -1)));
    const comp = previo > 0 && total > 0
      ? `<p class="cat-sub">${total >= previo ? '▲' : '▼'} ${Math.abs(Math.round((total / previo - 1) * 100))}% contra ${esc(nombreMes(sumarMeses(clave, -1)))} (${corto(previo)})</p>` : '';

    const porMedio = Object.entries(totales(clave).porMedio);
    hormigaDe(clave).forEach((g) => {
      const n = nombreMedio(g.medioId, g.medioNombre) || 'Sin medio';
      const f = porMedio.find((x) => x[0] === n);
      if (f) f[1] += g.monto; else porMedio.push([n, g.monto]);
    });

    return `<div class="rueda">${botones}
        <div class="dona"><svg viewBox="0 0 42 42" role="img" aria-label="Gastos por rubro"><circle cx="21" cy="21" r="15.9155" stroke="#23262e"/>${arcos}</svg>
          <div class="centro"><span>Gastos</span><b class="rojo">${corto(total)}</b><small class="verde">${corto(ingreso)}</small></div></div>
      </div>
      <p class="cat-sub" style="text-align:center">Tocá un rubro para ver el detalle.</p>
      ${total ? '' : '<div class="card empty-state"><p>Cargá los montos de tus gastos fijos para ver el gráfico.</p><button type="button" class="btn btn-primary" data-action="ir" data-tab="mes">Ir a gastos fijos</button></div>'}
      <section class="card balance"><span>Balance</span><b class="${ingreso - total < 0 ? 'rojo' : 'verde'}">${ingreso ? money(ingreso - total) : 'Falta cargar ingresos'}</b>
        <div class="duo"><div class="g"><span>Gastos</span><b>${corto(total)}</b></div><button type="button" class="i" data-action="nuevo-ingreso"><span>Ingresos +</span><b>${corto(ingreso)}</b></button></div>
        ${ingresosDe(clave).map((g) => `<button type="button" class="mini" data-action="editar-ingreso" data-id="${esc(g.id)}"><span>${esc(g.nombre)} · ${ddmm(g.fecha)}</span><b>${money(g.monto)}</b></button>`).join('')}
        ${comp}</section>
      <section class="card"><div class="barras">${barras}</div>
        <div class="tri"><div><span>Día (prom.)</span><b>${corto(salio / corridos)}</b></div><div><span>Hoy</span><b>${corto(hoyTot)}</b></div><div><span>Semana</span><b>${corto(semana)}</b></div></div>
        <ul class="ranking">${lista}</ul></section>
      ${porMedio.length ? `<h2 class="section-title">Pagado por medio de pago</h2><section class="card">${porMedio.sort((a, b) => b[1] - a[1]).map((m) => `<div class="stat"><span class="label">${esc(m[0])}</span><span class="value">${money(m[1])}</span></div>`).join('')}</section>` : ''}`;
  }

  // ---------- Detalle de un rubro ----------
  function verRubro(k) {
    const clave = ui.mes;
    const fijos = pagosDe(clave).filter((p) => (p.rubro || 'otros') === k);
    const sueltos = hormigaDe(clave).filter((g) => g.rubro === k).sort((a, b) => b.fecha.localeCompare(a.fecha));
    const montoDe = (p) => (p.estado === 'pagado' ? p.montoPagado : p.montoEstimado);
    const pagado = fijos.filter((p) => p.estado === 'pagado').reduce((t, p) => t + (p.montoPagado || 0), 0) + suma(sueltos);
    const pendiente = fijos.filter((p) => p.estado !== 'pagado').reduce((t, p) => t + (p.montoEstimado || 0), 0);
    const fila = (accion, id, nombre, monto, detalle) => `<li><button type="button" class="mini" data-action="${accion}" data-id="${esc(id)}">
      <span class="det"><span>${esc(nombre)}</span><small>${esc(detalle)}</small></span><b>${monto == null ? 'Sin monto' : money(monto)}</b></button></li>`;
    const filasFijos = fijos.map((p) => {
      const venc = fechaVencimiento(p, clave);
      const detalle = p.estado === 'pagado'
        ? ['Pagado ' + ddmm(p.fechaPago), nombreMedio(p.medioUsadoId, p.medioUsadoNombre)]
        : [venc ? 'Pendiente, vence ' + ddmm(venc) : 'Pendiente', nombreMedio(p.medioSugeridoId), p.debito ? 'Débito' : ''];
      return fila(state.meses[clave] ? 'abrir-pago' : 'cerrar-sheet', p.id, p.nombre, montoDe(p), detalle.filter(Boolean).join(' · '));
    }).join('');
    const filasSueltos = sueltos.map((g) => fila('editar-hormiga', g.id, g.nota || RUBROS[k][0], g.monto,
      [ddmm(g.fecha), nombreMedio(g.medioId, g.medioNombre)].filter(Boolean).join(' · '))).join('');

    abrirSheet(RUBROS[k][0], esc(nombreMes(clave)), `
      <div class="tri"><div><span>Total</span><b>${corto(pagado + pendiente)}</b></div><div><span>Pagado</span><b class="verde">${corto(pagado)}</b></div><div><span>Pendiente</span><b class="rojo">${corto(pendiente)}</b></div></div>
      ${filasFijos ? `<h2 class="section-title">Gastos fijos</h2><ul class="ranking">${filasFijos}</ul>` : ''}
      ${filasSueltos ? `<h2 class="section-title">Gastos hormiga</h2><ul class="ranking">${filasSueltos}</ul>` : ''}
      ${filasFijos || filasSueltos ? '' : '<p class="empty-state">No hay gastos en este rubro este mes.</p>'}
      <div class="stack" style="margin-top:12px">
        <button type="button" class="btn btn-primary btn-block" data-action="nuevo-hormiga" data-rubro="${k}">+ Anotar gasto en ${RUBROS[k][0]}</button>
        <button type="button" class="btn btn-secondary btn-block" data-action="cerrar-sheet">Cerrar</button>
      </div>`);
  }

  // ---------- Gastos hormiga ----------
  function vistaHormiga() {
    const clave = ui.mes;
    const lista = hormigaDe(clave).sort((a, b) => b.fecha.localeCompare(a.fecha));
    const total = suma(lista);
    const hoy = suma(state.hormiga.filter((g) => g.fecha === hoyISO()));
    const semana = suma(state.hormiga.filter((g) => diasHasta(g.fecha) <= 0 && diasHasta(g.fecha) > -7));
    const tope = state.topeHormiga;
    const porRubro = {};
    lista.forEach((g) => { porRubro[g.rubro] = (porRubro[g.rubro] || 0) + g.monto; });
    const mayor = Object.entries(porRubro).sort((a, b) => b[1] - a[1])[0];
    let fecha = '';
    const items = lista.map((g) => {
      const cab = g.fecha !== fecha ? `<li class="fecha">${fechaLarga(g.fecha)}</li>` : '';
      fecha = g.fecha;
      return `${cab}<li class="row"><button type="button" class="row-main" data-action="editar-hormiga" data-id="${esc(g.id)}">
        <span class="rc" style="--c:${RUBROS[g.rubro][1]}">${icoRubro(g.rubro)}</span>
        <span class="row-body"><span class="row-top"><span class="row-name">${esc(g.nota || RUBROS[g.rubro][0])}</span><span class="row-amount">${money(g.monto)}</span></span>
        <span class="row-meta">${esc([g.nota ? RUBROS[g.rubro][0] : '', nombreMedio(g.medioId, g.medioNombre)].filter(Boolean).join(' · '))}</span></span></button></li>`;
    }).join('');

    return `<section class="card"><div class="tri"><div><span>Hoy</span><b>${corto(hoy)}</b></div><div><span>Semana</span><b>${corto(semana)}</b></div><div><span>Mes</span><b class="rojo">${corto(total)}</b></div></div>
      ${tope ? `<div class="bar"><span style="width:${Math.min(100, (total / tope) * 100)}%;background:${total > tope ? 'var(--danger)' : total > tope * .8 ? 'var(--warn)' : 'var(--ok)'}"></span></div>
      <p class="cat-sub">${total > tope ? `Te pasaste ${corto(total - tope)} del tope` : `Te quedan ${corto(tope - total)} de ${corto(tope)}`}</p>` : ''}
      <button type="button" class="text-btn" data-action="tope">${tope ? 'Cambiar tope' : 'Ponerme un tope mensual'}</button></section>
      <button type="button" class="btn btn-primary btn-block" style="margin-top:12px" data-action="nuevo-hormiga">+ Anotar gasto</button>
      ${mayor ? `<section class="card" style="margin-top:12px">Donde más se te va: <b>${RUBROS[mayor[0]][0]}</b> (${corto(mayor[1])}). Si lo bajás a la mitad todos los meses, son <b class="verde">${corto(mayor[1] * 6)}</b> al año.</section>` : ''}
      <ul class="list" style="margin-top:12px">${items || '<li class="card empty-state">Todavía no anotaste gastos hormiga este mes.</li>'}</ul>`;
  }

  // ---------- Débitos y vencimientos ----------
  function proximos(dias) {
    const res = [];
    [mesActual(), sumarMeses(mesActual(), 1)].forEach((clave) => {
      pagosDe(clave).forEach((p) => {
        if (p.estado === 'pagado' || !p.vencimientoDia) return;
        const fecha = fechaVencimiento(p, clave);
        const n = diasHasta(fecha);
        if (n <= dias) res.push({ p, clave, fecha, n });
      });
    });
    return res.sort((a, b) => a.fecha.localeCompare(b.fecha));
  }

  function linkCalendario(c) {
    const hoy = mesActual();
    let clave = hoy;
    if (`${hoy}-${pad2(Math.min(c.vencimientoDia, diasDelMes(hoy)))}` < hoyISO()) clave = sumarMeses(hoy, 1);
    const inicio = new Date(`${clave}-${pad2(Math.min(c.vencimientoDia, diasDelMes(clave)))}T12:00`);
    const fin = new Date(inicio.getTime() + 864e5);
    const f = (d) => `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
    let regla = `RRULE:FREQ=MONTHLY;${c.vencimientoDia > 28 ? `BYMONTHDAY=${[28, 29, 30, 31].filter((n) => n <= c.vencimientoDia)};BYSETPOS=-1` : `BYMONTHDAY=${c.vencimientoDia}`}`;
    if (c.cuotas && nroCuota(c, clave) <= c.cuotas) regla += `;COUNT=${c.cuotas - nroCuota(c, clave) + 1}`;
    const q = new URLSearchParams({ action: 'TEMPLATE', text: `Débito: ${c.nombre}`, dates: `${f(inicio)}/${f(fin)}`, recur: regla, details: 'Dejar la plata preparada (Gastos Ju).' });
    return `https://calendar.google.com/calendar/render?${q}`;
  }

  // ---------- Avisos y promos ----------
  const promoVigente = (p) => (!p.desde || p.desde <= hoyISO()) && (!p.hasta || p.hasta >= hoyISO());
  const promoHoy = (p) => promoVigente(p) && (!p.dias.length || p.dias.includes(new Date().getDay()));

  function avisosActuales() {
    const res = proximos(5).map((x) => ({
      tipo: x.n < 0 ? 'danger' : 'warn',
      texto: `${x.n < 0 ? `${x.p.nombre} ${cuando(x.n)}` : `${x.p.debito ? 'Débito' : 'Vence'} ${x.p.nombre} ${cuando(x.n)}`}${x.p.montoEstimado != null ? ': ' + money(x.p.montoEstimado) : ''}`
    }));
    state.promos.filter(promoHoy).forEach((p) => res.push({ tipo: 'ok', texto: `Hoy: ${p.titulo}${nombreMedio(p.medioId) ? ' con ' + nombreMedio(p.medioId) : ''}` }));
    state.promos.filter((p) => promoVigente(p) && p.hasta && diasHasta(p.hasta) <= 3).forEach((p) => res.push({ tipo: 'warn', texto: `La promo “${p.titulo}” termina ${cuando(diasHasta(p.hasta))}` }));
    state.medios.forEach((m) => [['cierreDia', 'Cierra'], ['vencDia', 'Vence el resumen de']].forEach(([campo, txt]) => {
      if (!m[campo]) return;
      const k = `${mesActual()}-${pad2(Math.min(m[campo], diasDelMes(mesActual())))}`;
      const n = diasHasta(k);
      if (n >= 0 && n <= 5) res.push({ tipo: 'warn', texto: `${txt} ${m.nombre} ${cuando(n)}` });
    }));
    const h = suma(hormigaDe(mesActual()));
    if (state.topeHormiga && h > state.topeHormiga * .8) res.push({ tipo: h > state.topeHormiga ? 'danger' : 'warn', texto: `Gastos hormiga: ${corto(h)} de un tope de ${corto(state.topeHormiga)}` });
    return res;
  }

  function vistaAvisos() {
    asegurarMes(mesActual());
    const avisos = avisosActuales();
    const promos = state.promos.slice().sort((a, b) => promoVigente(b) - promoVigente(a));
    return `<h2 class="section-title">Para hoy y los próximos días</h2>
      <ul class="list">${avisos.map((a) => `<li class="card aviso ${a.tipo}">${esc(a.texto)}</li>`).join('') || '<li class="card empty-state">No hay nada urgente.</li>'}</ul>
      <h2 class="section-title">Promos y beneficios de mis tarjetas</h2>
      <ul class="list">${promos.map((p) => `<li class="row"><button type="button" class="row-main" data-action="editar-promo" data-id="${esc(p.id)}"><span class="row-body">
        <span class="row-top"><span class="row-name">${esc(p.titulo)}</span><span class="badge ${promoVigente(p) ? 'ok' : ''}">${promoVigente(p) ? 'Vigente' : p.hasta && p.hasta < hoyISO() ? 'Terminada' : 'Todavía no'}</span></span>
        <span class="row-meta">${esc([nombreMedio(p.medioId), p.dias.length ? p.dias.map((d) => DIAS[d]).join(', ') : 'Todos los días', p.hasta ? 'hasta ' + fechaLarga(p.hasta) : '', p.nota].filter(Boolean).join(' · '))}</span></span></button></li>`).join('') || '<li class="card empty-state">Anotá acá las promos de tus bancos y billeteras. El día que correspondan aparecen arriba.</li>'}</ul>
      <button type="button" class="btn btn-primary btn-block" style="margin-top:12px" data-action="nueva-promo">+ Agregar promo</button>`;
  }

  // ---------- Formularios nuevos ----------
  function formulario(titulo, campos, alGuardar, alBorrar) {
    abrirSheet(titulo, '', `<form id="formX" novalidate autocomplete="off">${campos}
      <span class="error" id="errX" hidden></span><div class="stack">
      <button type="submit" class="btn btn-primary btn-block">Guardar</button>
      ${alBorrar ? '<button type="button" class="btn btn-danger-outline btn-block" id="borrarX">Borrar</button>' : ''}
      <button type="button" class="btn btn-secondary btn-block" data-action="cerrar-sheet">Cancelar</button></div></form>`);
    const form = $('#formX');
    const terminar = (msg) => { guardar(); cerrarSheet(); render(); toast(msg); };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const error = alGuardar(form);
      if (error) { $('#errX').textContent = error; $('#errX').hidden = false; return; }
      terminar('Guardado');
    });
    if (alBorrar) $('#borrarX').addEventListener('click', async () => {
      if (!await confirmar({ titulo: '¿Borrar?', mensaje: 'No se puede deshacer.', ok: 'Borrar', peligro: true })) return;
      alBorrar();
      terminar('Borrado');
    });
  }
  const campoMonto = (v) => `<div class="field"><label for="xMonto">Monto</label><div class="input-money"><span>$</span><input type="text" id="xMonto" inputmode="decimal" value="${esc(montoParaInput(v))}" placeholder="0"></div></div>`;
  const campoFecha = (id, etiqueta, v) => `<div class="field"><label for="${id}">${etiqueta}</label><input type="date" id="${id}" value="${esc(v || '')}"></div>`;
  const campoTexto = (id, etiqueta, v, ej) => `<div class="field"><label for="${id}">${etiqueta}</label><input type="text" id="${id}" maxlength="80" value="${esc(v || '')}" placeholder="${ej}"></div>`;
  const chipsMedio = (sel) => `<div class="field"><span class="label">Medio de pago</span>${chipsHTML('medio', state.medios.map((m) => ({ valor: m.id, texto: m.nombre })), sel)}</div>`;
  const leerMonto = () => { const n = parseMonto($('#xMonto').value); return n > 0 ? n : null; };
  const guardarEn = (lista, viejo, datos) => { if (viejo) Object.assign(viejo, datos); else state[lista].push({ id: uid(), ...datos }); };

  function formHormiga(g, rubro) {
    formulario(g ? 'Editar gasto' : 'Gasto hormiga',
      `${campoMonto(g && g.monto)}<div class="field"><label for="xRubro">Rubro</label><select id="xRubro">${opcionesRubro(g ? g.rubro : rubro || 'comida')}</select></div>
      ${chipsMedio(g && g.medioId)}${campoTexto('xNota', 'En qué (opcional)', g && g.nota, 'Ej.: café')}${campoFecha('xFecha', 'Fecha', g ? g.fecha : hoyISO())}`,
      (form) => {
        const monto = leerMonto();
        if (!monto) return 'Ingresá un monto válido.';
        const medioId = valorChip(form, 'medio');
        const fecha = esFecha($('#xFecha').value) ? $('#xFecha').value : hoyISO();
        guardarEn('hormiga', g, { monto, fecha, rubro: $('#xRubro').value, medioId, medioNombre: medioId ? nombreMedio(medioId) : null, nota: $('#xNota').value.trim() });
        ui.mes = fecha.slice(0, 7);
      }, g && (() => { state.hormiga = state.hormiga.filter((x) => x !== g); }));
  }

  function formIngreso(g) {
    formulario(g ? 'Editar ingreso' : 'Nuevo ingreso',
      `${campoTexto('xNombre', 'De qué', g && g.nombre, 'Ej.: sueldo, ventas')}${campoMonto(g && g.monto)}${campoFecha('xFecha', 'Fecha', g ? g.fecha : (ui.mes === mesActual() ? hoyISO() : ui.mes + '-01'))}`,
      () => {
        const monto = leerMonto();
        if (!monto || !esFecha($('#xFecha').value)) return 'Completá monto y fecha.';
        guardarEn('ingresos', g, { monto, fecha: $('#xFecha').value, nombre: $('#xNombre').value.trim() || 'Ingreso' });
      }, g && (() => { state.ingresos = state.ingresos.filter((x) => x !== g); }));
  }

  function formPromo(p) {
    formulario(p ? 'Editar promo' : 'Nueva promo',
      `${campoTexto('xTitulo', 'Beneficio', p && p.titulo, 'Ej.: 20% en supermercado')}${chipsMedio(p && p.medioId)}
      <div class="field"><span class="label">Días (ninguno = todos)</span><div class="dias">${DIAS.map((d, i) => `<label><input type="checkbox" value="${i}" ${p && p.dias.includes(i) ? 'checked' : ''}>${d}</label>`).join('')}</div></div>
      ${campoFecha('xDesde', 'Desde (opcional)', p && p.desde)}${campoFecha('xHasta', 'Hasta (opcional)', p && p.hasta)}${campoTexto('xNota', 'Tope o condiciones (opcional)', p && p.nota, 'Ej.: tope de reintegro')}`,
      (form) => {
        const titulo = $('#xTitulo').value.trim();
        if (!titulo) return 'Escribí el beneficio.';
        guardarEn('promos', p, {
          titulo, medioId: valorChip(form, 'medio'), dias: [...form.querySelectorAll('.dias input:checked')].map((x) => Number(x.value)),
          desde: $('#xDesde').value || null, hasta: $('#xHasta').value || null, nota: $('#xNota').value.trim()
        });
      }, p && (() => { state.promos = state.promos.filter((x) => x !== p); }));
  }

  const porId = (lista, id) => state[lista].find((x) => x.id === id);
  const ACCIONES = {
    'ir': (el) => irATab(el.dataset.tab),
    'detalle': (el) => verRubro(el.dataset.rubro),
    'nuevo-hormiga': (el) => formHormiga(null, el.dataset.rubro),
    'editar-hormiga': (el, id) => formHormiga(porId('hormiga', id)),
    'nuevo-ingreso': () => formIngreso(null),
    'editar-ingreso': (el, id) => formIngreso(porId('ingresos', id)),
    'nueva-promo': () => formPromo(null),
    'editar-promo': (el, id) => formPromo(porId('promos', id)),
    'pagar': (el, id) => {
      const clave = el.dataset.mes;
      asegurarMes(clave, true);
      const p = state.meses[clave].pagos.find((x) => x.conceptoId === id);
      if (p) { ui.mes = clave; render(); abrirPago(p.id); }
    },
    'tope': () => formulario('Tope mensual de gastos hormiga', campoMonto(state.topeHormiga), () => { state.topeHormiga = leerMonto(); })
  };

  // ============================================================
  // Eventos
  // ============================================================
  document.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('.tabbar button[data-tab]');
    if (tabBtn) { irATab(tabBtn.dataset.tab); return; }

    const el = e.target.closest('[data-action]');
    if (!el) return;
    const id = el.dataset.id;
    const formId = el.closest('form') && el.closest('form').dataset.id;

    switch (el.dataset.action) {
      case 'mes-anterior': ui.mes = sumarMeses(ui.mes, -1); render(); break;
      case 'mes-siguiente': ui.mes = sumarMeses(ui.mes, 1); render(); break;
      case 'mes-actual': ui.mes = mesActual(); render(); break;
      case 'generar-mes': asegurarMes(ui.mes, true); render(); break;
      case 'ir-config': irATab('config'); break;
      case 'abrir-mes': ui.mes = el.dataset.mes; irATab('mes'); break;
      case 'abrir-pago': abrirPago(id); break;
      case 'copiar': copiar(el.dataset.texto); break;
      case 'deshacer-pago': deshacerPago(formId); break;
      case 'cerrar-sheet': cerrarSheet(); break;
      case 'chip': {
        const grupo = el.closest('[role="radiogroup"]');
        const yaElegido = el.getAttribute('aria-checked') === 'true';
        grupo.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-checked', 'false'));
        // Tocar de nuevo el elegido lo deselecciona (salvo en categoría, que es obligatoria).
        if (!yaElegido || grupo.dataset.grupo === 'categoria') el.setAttribute('aria-checked', 'true');
        break;
      }
      case 'nuevo-concepto': abrirConcepto(null); break;
      case 'editar-concepto': abrirConcepto(id); break;
      case 'borrar-concepto': borrarConcepto(formId); break;
      case 'subir': moverConcepto(id, -1); break;
      case 'bajar': moverConcepto(id, 1); break;
      case 'editar-medio': editarMedio(id); break;
      case 'borrar-medio': borrarMedio(id); break;
      case 'exportar-json': exportarJSON(); break;
      case 'exportar-csv': exportarCSV(); break;
      case 'importar-json': $('#importFile').value = ''; $('#importFile').click(); break;
      default: if (ACCIONES[el.dataset.action]) ACCIONES[el.dataset.action](el, id); break;
    }
  });

  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset && el.dataset.change === 'toggle-activo') toggleActivo(el.dataset.id, el.checked);
  });

  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'formMedio') return;
    e.preventDefault();
    const input = $('#nuevoMedio');
    if (agregarMedio(input.value)) {
      const nuevo = $('#nuevoMedio');
      if (nuevo) nuevo.focus();
    }
  });

  document.addEventListener('input', (e) => {
    const campo = e.target.closest('.field.invalid');
    if (campo) {
      campo.classList.remove('invalid');
      const err = campo.querySelector('.error');
      if (err) err.hidden = true;
    }
  });

  $('#importFile').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) importarArchivo(f);
  });

  // Si la app queda abierta y cambia el día o el mes, se actualiza sola.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    const actual = mesActual();
    if (actual !== ui.ultimoMesVisto) {
      if (ui.mes === ui.ultimoMesVisto) ui.mes = actual;
      ui.ultimoMesVisto = actual;
    }
    if (!sheet.open) render();
  });

  // ============================================================
  // Inicio
  // ============================================================
  if (esPrimeraVez) guardar();
  asegurarMes(mesActual());
  cargarDebitos();
  $('#storageBanner').hidden = guardadoOk;
  render();
  if (avisoInicial) toast(avisoInicial);

  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  } catch (e) { /* no disponible */ }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => { /* sin https no hay modo offline */ });
    });
  }
})();
