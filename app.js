// Datos de contacto: reemplazar por los reales
const WHATSAPP = "595981123456";
// Zona horaria en la que se cumplen los horarios de atención
const ZONA_HORARIA = "America/Asuncion";

const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const puntero = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const conObservador = "IntersectionObserver" in window;

// Números con punto de miles (70.000)
const conPuntos = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

// Año en el pie
document.querySelectorAll("#anio").forEach(el => {
  el.textContent = new Date().getFullYear();
});

// Menú en celulares
const botonMenu = document.querySelector(".menu-boton");
const menu = document.getElementById("menu");
if (botonMenu && menu) {
  const cerrarMenu = () => {
    menu.classList.remove("abierto");
    botonMenu.setAttribute("aria-expanded", "false");
    botonMenu.setAttribute("aria-label", "Abrir menú");
  };
  botonMenu.addEventListener("click", () => {
    const abierto = menu.classList.toggle("abierto");
    botonMenu.setAttribute("aria-expanded", abierto);
    botonMenu.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
  });
  menu.querySelectorAll("a").forEach(a => a.addEventListener("click", cerrarMenu));
}

// Botones de contratación: abren WhatsApp con el mensaje armado
document.querySelectorAll("[data-plan]").forEach(boton => {
  const plan = boton.dataset.plan;
  const texto = boton.dataset.mensaje ? boton.dataset.mensaje : plan
    ? `Hola, quiero contratar el plan ${plan} de EntreNos. Soy mayor de 18 años. ¿Cómo realizo el pago?`
    : "Hola, quiero información para contratar un plan de EntreNos. Soy mayor de 18 años.";
  boton.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
  boton.target = "_blank";
  boton.rel = "noopener";
});

// Barra de progreso, encabezado compacto y botón flotante
const progreso = document.querySelector(".progreso");
const encabezado = document.querySelector(".encabezado");
const botonFlotante = document.querySelector(".boton-flotante");
let desplazamientoPendiente = false;

// Elementos que se desplazan a otra velocidad que la página
const paralajes = reducido ? [] : [...document.querySelectorAll("[data-paralaje], [data-paralaje-x]")];
const inclinables = reducido ? [] : [...document.querySelectorAll("[data-inclinar]")];
function moverParalaje() {
  const alto = window.innerHeight;
  // Sin mouse, la inclinación la marca la posición del elemento en la pantalla
  if (!puntero) {
    inclinables.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > alto) return;
      const d = Math.max(-1, Math.min(1, (r.top + r.height / 2 - alto / 2) / (alto / 2)));
      el.style.setProperty("--rx", (d * 14).toFixed(2) + "deg");
    });
  }
  paralajes.forEach(el => {
    const r = el.parentElement.getBoundingClientRect();
    if (r.bottom < -200 || r.top > alto + 200) return;
    const distancia = r.top + r.height / 2 - alto / 2;
    if (el.dataset.paralajeX) {
      el.style.setProperty("--parx", (distancia * Number(el.dataset.paralajeX)).toFixed(1) + "px");
    } else {
      el.style.setProperty("--par", (distancia * Number(el.dataset.paralaje)).toFixed(1) + "px");
    }
  });
}

function alDesplazar() {
  const y = window.scrollY;
  const maximo = document.documentElement.scrollHeight - window.innerHeight;
  if (progreso) progreso.style.transform = `scaleX(${maximo > 0 ? Math.min(y / maximo, 1) : 0})`;
  if (encabezado) encabezado.classList.toggle("con-sombra", y > 10);
  if (botonFlotante) botonFlotante.classList.toggle("visible", y > 700);
  moverParalaje();
  desplazamientoPendiente = false;
}
window.addEventListener("scroll", () => {
  if (!desplazamientoPendiente) {
    desplazamientoPendiente = true;
    requestAnimationFrame(alDesplazar);
  }
}, { passive: true });
alDesplazar();

// Menú: resalta la sección visible
const enlacesMenu = document.querySelectorAll('.menu > a[href^="#"], .legal-indice a[href^="#"]');
if (enlacesMenu.length && conObservador) {
  const mapa = new Map();
  enlacesMenu.forEach(a => {
    const seccion = document.querySelector(a.getAttribute("href"));
    if (seccion) mapa.set(seccion, a);
  });
  const espia = new IntersectionObserver(entradas => {
    entradas.forEach(e => {
      if (e.isIntersecting) {
        enlacesMenu.forEach(a => a.classList.remove("activo"));
        mapa.get(e.target).classList.add("activo");
      }
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  mapa.forEach((a, seccion) => espia.observe(seccion));
}

// Aparición de elementos al bajar
const revelables = document.querySelectorAll(".revelar");
if (conObservador && !reducido) {
  const observador = new IntersectionObserver((entradas, obs) => {
    entradas.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add("visible");
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
  revelables.forEach(el => observador.observe(el));
} else {
  revelables.forEach(el => el.classList.add("visible"));
}

// Números que cuentan hacia arriba
if (conObservador && !reducido) {
  document.querySelectorAll("[data-contar]").forEach(el => {
    const meta = Number(el.dataset.contar);
    const sufijo = el.dataset.sufijo || "";
    const redondeo = meta >= 10000 ? 1000 : 1;
    el.textContent = "0" + sufijo;
    const obs = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      const inicio = performance.now();
      const duracion = 1400;
      const paso = t => {
        const p = Math.min((t - inicio) / duracion, 1);
        const valor = Math.round(meta * (1 - Math.pow(1 - p, 3)) / redondeo) * redondeo;
        el.textContent = conPuntos(p < 1 ? valor : meta) + sufijo;
        if (p < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    }, { threshold: 0.6 });
    obs.observe(el);
  });
}

// Frases que se escriben solas en el título
const escribir = document.querySelector("[data-frases]");
if (escribir && !reducido) {
  const frases = JSON.parse(escribir.dataset.frases);
  let indice = 0;
  let letras = frases[0].length;
  let borrando = true;

  function ciclo() {
    const frase = frases[indice];
    if (borrando) {
      letras--;
      escribir.textContent = frase.slice(0, letras);
      if (letras <= 0) {
        borrando = false;
        indice = (indice + 1) % frases.length;
        setTimeout(ciclo, 350);
        return;
      }
      setTimeout(ciclo, 35);
    } else {
      letras++;
      escribir.textContent = frase.slice(0, letras);
      if (letras >= frase.length) {
        borrando = true;
        setTimeout(ciclo, 2600);
        return;
      }
      setTimeout(ciclo, 70);
    }
  }
  setTimeout(ciclo, 3200);
}

// Chat de ejemplo que se escribe en vivo
const chat = document.getElementById("chat-mensajes");
if (chat && !reducido) {
  const mensajes = [...chat.querySelectorAll(".burbuja")].map(p => ({
    quien: p.classList.contains("yo") ? "yo" : "ella",
    texto: p.textContent
  }));
  const esperar = ms => new Promise(r => setTimeout(r, ms));

  async function reproducir() {
    while (true) {
      chat.innerHTML = "";
      chat.classList.remove("desvanecer");
      await esperar(700);
      for (const m of mensajes) {
        if (m.quien === "ella") {
          const escribiendo = document.createElement("p");
          escribiendo.className = "escribiendo";
          escribiendo.innerHTML = "<span></span><span></span><span></span>";
          chat.appendChild(escribiendo);
          await esperar(1500);
          escribiendo.remove();
        } else {
          await esperar(900);
        }
        const burbuja = document.createElement("p");
        burbuja.className = "burbuja " + m.quien;
        burbuja.textContent = m.texto;
        chat.appendChild(burbuja);
        await esperar(1100);
      }
      await esperar(4000);
      chat.classList.add("desvanecer");
      await esperar(600);
    }
  }
  reproducir();
}

// Título de la portada: las palabras entran una por una
if (!reducido) document.querySelectorAll(".portada h1, [data-palabras]").forEach(tituloPortada => {
  let orden = 0;
  let ultima = null;
  const envolver = nodo => {
    [...nodo.childNodes].forEach(hijo => {
      if (hijo.nodeType === 3) {
        const trozos = document.createDocumentFragment();
        hijo.textContent.split(/(\s+)/).forEach(parte => {
          if (!parte) return;
          if (/^\s+$/.test(parte)) { trozos.append(" "); return; }
          // La puntuación suelta se pega a la palabra anterior para que no salte de línea
          if (/^[.,;:!?]+$/.test(parte) && ultima) { ultima.textContent += parte; return; }
          ultima = document.createElement("span");
          ultima.className = "palabra";
          ultima.style.setProperty("--p", orden++);
          ultima.textContent = parte;
          trozos.append(ultima);
        });
        hijo.replaceWith(trozos);
      } else if (hijo.nodeType === 1 && hijo.tagName !== "BR") {
        envolver(hijo);
      }
    });
  };
  envolver(tituloPortada);
  tituloPortada.classList.add("por-palabras");
});

// Corazones que suben en la portada y en el cierre
if (!reducido) {
  document.querySelectorAll(".corazones").forEach(caja => {
    for (let i = 0; i < 9; i++) {
      const corazon = document.createElement("span");
      corazon.style.cssText =
        `--x:${(Math.random() * 100).toFixed(1)}%;` +
        `--t:${(8 + Math.random() * 8).toFixed(1)}s;` +
        `--r:${(-Math.random() * 14).toFixed(1)}s;` +
        `--e:${(0.5 + Math.random()).toFixed(2)}`;
      caja.appendChild(corazon);
    }
  });
}

// Luz suave que acompaña al cursor por toda la página
const luzCursor = document.querySelector(".luz-cursor");
if (luzCursor && !reducido) {
  let x = window.innerWidth / 2, y = window.innerHeight / 3;
  let destinoX = x, destinoY = y, siguiendo = false;
  const seguir = () => {
    x += (destinoX - x) * 0.12;
    y += (destinoY - y) * 0.12;
    luzCursor.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    if (Math.abs(destinoX - x) + Math.abs(destinoY - y) > 0.5) requestAnimationFrame(seguir);
    else siguiendo = false;
  };
  const llevar = (cx, cy) => {
    destinoX = cx;
    destinoY = cy;
    luzCursor.classList.add("activa");
    if (!siguiendo) { siguiendo = true; requestAnimationFrame(seguir); }
  };
  window.addEventListener("pointermove", e => llevar(e.clientX, e.clientY), { passive: true });
  window.addEventListener("pointerdown", e => llevar(e.clientX, e.clientY), { passive: true });
  window.addEventListener("touchmove", e => {
    const t = e.touches[0];
    if (t) llevar(t.clientX, t.clientY);
  }, { passive: true });
}

// Corazones que saltan al tocar la portada o el cierre
if (!reducido) {
  document.querySelectorAll(".portada, .cierre, .acceso-lado").forEach(zona => {
    zona.addEventListener("pointerdown", e => {
      if (e.target.closest("a, button")) return;
      const r = zona.getBoundingClientRect();
      for (let i = 0; i < 6; i++) {
        const chispa = document.createElement("span");
        chispa.className = "chispa";
        chispa.style.cssText =
          `left:${(e.clientX - r.left).toFixed(0)}px;top:${(e.clientY - r.top).toFixed(0)}px;` +
          `--dx:${(Math.random() * 120 - 60).toFixed(0)}px;--dy:${(-50 - Math.random() * 90).toFixed(0)}px;` +
          `--e:${(0.6 + Math.random() * 0.9).toFixed(2)};--g:${(Math.random() * 60 - 30).toFixed(0)}deg`;
        zona.appendChild(chispa);
        chispa.addEventListener("animationend", () => chispa.remove());
      }
    });
  });
}

// Pantallas táctiles: lo que en escritorio pasa con el mouse, aquí pasa al desplazar,
// al tocar o al mover el teléfono
if (!puntero && !reducido) {
  // El elemento que cruza el centro de la pantalla se destaca, como un "hover"
  if (conObservador) {
    const foco = new IntersectionObserver(entradas => {
      entradas.forEach(e => e.target.classList.toggle("enfoque", e.isIntersecting));
    }, { rootMargin: "-36% 0px -36% 0px" });
    document.querySelectorAll(".gusto, .tramo, .plan, .condicion, .preguntas-lista details, .horarios li")
      .forEach(el => foco.observe(el));
  }

  // Al inclinar el teléfono, el fondo y las piezas flotantes se mueven
  let giroPendiente = false;
  window.addEventListener("deviceorientation", e => {
    if (e.gamma == null || e.beta == null || giroPendiente) return;
    giroPendiente = true;
    requestAnimationFrame(() => {
      const limitar = v => Math.max(-1, Math.min(1, v));
      const gx = limitar(e.gamma / 28);
      const gy = limitar((e.beta - 45) / 28);
      document.documentElement.style.setProperty("--gx", gx.toFixed(3));
      document.documentElement.style.setProperty("--gy", gy.toFixed(3));
      inclinables.forEach(el => el.style.setProperty("--ry", (gx * 12).toFixed(2) + "deg"));
      giroPendiente = false;
    });
  }, { passive: true });
}

// Pasos de "cómo funciona": en celular se deslizan de lado, con puntos de avance
const camino = document.querySelector(".camino");
if (camino) {
  const tramos = [...camino.querySelectorAll(".tramo")];
  const puntos = document.createElement("div");
  puntos.className = "camino-puntos";
  tramos.forEach((tramo, i) => {
    const punto = document.createElement("button");
    punto.type = "button";
    punto.setAttribute("aria-label", "Ir al paso " + (i + 1));
    punto.addEventListener("click", () => {
      const izquierda = tramo.getBoundingClientRect().left - camino.getBoundingClientRect().left + camino.scrollLeft - 20;
      camino.scrollTo({ left: izquierda, behavior: reducido ? "auto" : "smooth" });
    });
    puntos.appendChild(punto);
  });
  camino.after(puntos);
  if (conObservador) {
    const vista = new IntersectionObserver(entradas => {
      entradas.forEach(e => {
        if (!e.isIntersecting) return;
        const i = tramos.indexOf(e.target);
        [...puntos.children].forEach((p, n) => p.classList.toggle("activo", n === i));
      });
    }, { root: camino, threshold: 0.6 });
    tramos.forEach(t => vista.observe(t));
  }
}

// Luz que sigue al mouse en la portada
if (!reducido) document.querySelectorAll(".portada, .acceso-lado").forEach(portada => {
  const iluminar = e => {
    const r = portada.getBoundingClientRect();
    portada.style.setProperty("--mx", (e.clientX - r.left) + "px");
    portada.style.setProperty("--my", (e.clientY - r.top) + "px");
  };
  portada.addEventListener("pointermove", iluminar);
  portada.addEventListener("pointerdown", iluminar);
});

// Tarjetas de planes que se inclinan
if (puntero && !reducido) {
  document.querySelectorAll("[data-inclinar]").forEach(el => {
    el.addEventListener("pointermove", e => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      el.style.setProperty("--ry", ((x - 0.5) * 10).toFixed(2) + "deg");
      el.style.setProperty("--rx", ((0.5 - y) * 10).toFixed(2) + "deg");
      el.style.setProperty("--px", (x * 100) + "%");
      el.style.setProperty("--py", (y * 100) + "%");
    });
    el.addEventListener("pointerleave", () => {
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    });
  });
}

// Onda al tocar los botones
if (!reducido) {
  document.querySelectorAll(".boton").forEach(boton => {
    boton.addEventListener("pointerdown", e => {
      const r = boton.getBoundingClientRect();
      const d = Math.max(r.width, r.height);
      const onda = document.createElement("span");
      onda.className = "onda";
      onda.style.width = onda.style.height = d + "px";
      onda.style.left = (e.clientX - r.left - d / 2) + "px";
      onda.style.top = (e.clientY - r.top - d / 2) + "px";
      boton.appendChild(onda);
      onda.addEventListener("animationend", () => onda.remove());
    });
  });
}

// Horarios: día de hoy y estado en vivo
const filasHorario = document.querySelectorAll(".horarios li[data-dias]");
const estadoAhora = document.getElementById("estado-ahora");
const estadoTexto = document.getElementById("estado-texto");

function horaEnZona() {
  try {
    const partes = new Intl.DateTimeFormat("en-US", {
      timeZone: ZONA_HORARIA,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).formatToParts(new Date());
    const dato = tipo => partes.find(p => p.type === tipo).value;
    const dias = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { dia: dias[dato("weekday")], minutos: Number(dato("hour")) % 24 * 60 + Number(dato("minute")) };
  } catch (e) {
    const ahora = new Date();
    return { dia: ahora.getDay(), minutos: ahora.getHours() * 60 + ahora.getMinutes() };
  }
}

const aMinutos = texto => {
  const [h, m] = texto.split(":").map(Number);
  return h * 60 + m;
};

function actualizarHorario() {
  if (!filasHorario.length) return;
  const { dia, minutos } = horaEnZona();
  let abierto = false;
  filasHorario.forEach(fila => {
    const dias = fila.dataset.dias.split(",").map(Number);
    const esHoy = dias.includes(dia);
    fila.classList.toggle("hoy", esHoy);
    if (esHoy && fila.dataset.desde && fila.dataset.hasta) {
      abierto = minutos >= aMinutos(fila.dataset.desde) && minutos < aMinutos(fila.dataset.hasta);
    }
  });
  // Marca de la hora actual sobre la escala de 08:00 a 24:00
  const lista = document.querySelector(".horarios");
  if (lista) {
    const posicion = (minutos - 480) / 960 * 100;
    lista.classList.toggle("con-ahora", posicion >= 0 && posicion <= 100);
    lista.style.setProperty("--ahora", posicion + "%");
  }
  if (estadoAhora && estadoTexto) {
    estadoAhora.hidden = false;
    estadoAhora.classList.toggle("cerrado", !abierto);
    estadoTexto.textContent = abierto
      ? "Amara está respondiendo ahora"
      : "Fuera de horario: tu mensaje se responde en el próximo turno";
  }
}
actualizarHorario();
setInterval(actualizarHorario, 60000);

// Preguntas frecuentes que se abren con suavidad
if (!reducido && "animate" in Element.prototype) {
  document.querySelectorAll("details").forEach(detalle => {
    const resumen = detalle.querySelector("summary");
    resumen.addEventListener("click", e => {
      e.preventDefault();
      if (detalle.dataset.animando) return;
      detalle.dataset.animando = "1";
      detalle.style.overflow = "hidden";
      const desde = detalle.offsetHeight;
      let hasta;
      const cerrando = detalle.open;
      if (cerrando) {
        detalle.classList.add("cerrando");
        hasta = resumen.offsetHeight + (detalle.offsetHeight - detalle.clientHeight);
      } else {
        detalle.open = true;
        hasta = detalle.offsetHeight;
      }
      const anim = detalle.animate(
        { height: [desde + "px", hasta + "px"] },
        { duration: 380, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" }
      );
      anim.onfinish = () => {
        if (cerrando) detalle.open = false;
        detalle.classList.remove("cerrando");
        anim.cancel();
        detalle.style.overflow = "";
        delete detalle.dataset.animando;
      };
    });
  });
}

// Confirmación de mayoría de edad (solo en la portada)
const edad = document.getElementById("edad");
if (edad) {
  let confirmado = false;
  try { confirmado = localStorage.getItem("entrenos-edad") === "si"; } catch (e) {}

  if (!confirmado) {
    edad.hidden = false;
    document.body.style.overflow = "hidden";
  }

  document.getElementById("edad-si").addEventListener("click", () => {
    try { localStorage.setItem("entrenos-edad", "si"); } catch (e) {}
    const cerrar = () => {
      edad.hidden = true;
      edad.classList.remove("saliendo");
      document.body.style.overflow = "";
    };
    if (reducido) {
      cerrar();
    } else {
      edad.classList.add("saliendo");
      setTimeout(cerrar, 350);
    }
  });

  document.getElementById("edad-no").addEventListener("click", () => {
    document.getElementById("edad-rechazo").hidden = false;
    document.querySelector(".edad-botones").hidden = true;
  });
}
