// Inicio de sesión y registro del área de clientes.
(function () {
  const config = window.ENTRENOS_CONFIG || {};
  const habilitado = Boolean(config.supabaseUrl && config.supabaseAnonKey && window.supabase);
  const cliente = habilitado
    ? window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey, {
        db: { schema: config.schema || "entrenos" }
      })
    : null;

  const vistaFormulario = document.getElementById("vista-formulario");
  const vistaCuenta = document.getElementById("vista-cuenta");
  const formulario = document.getElementById("form-acceso");
  if (!formulario) return;

  const pestanas = document.querySelectorAll("[data-modo]");
  const mensaje = document.getElementById("form-mensaje");
  const boton = document.getElementById("form-boton");
  const casillaEdad = document.getElementById("casilla-edad");
  const ayudaClave = document.getElementById("ayuda-clave");
  const campoNacimiento = document.getElementById("campo-nacimiento");
  const titulo = document.getElementById("acceso-titulo");
  let modo = "entrar";

  const textos = {
    entrar: { boton: "Iniciar sesión", clave: "current-password" },
    crear: { boton: "Crear cuenta", clave: "new-password" }
  };

  // Opciones de la fecha de nacimiento. Los años empiezan en quien cumple 18 este año.
  const meses = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
  const opcion = (valor, texto) => new Option(texto, valor);
  for (let d = 1; d <= 31; d++) formulario.dia.add(opcion(d, d));
  meses.forEach((nombre, i) => formulario.mes.add(opcion(i + 1, nombre)));
  const anioActual = new Date().getFullYear();
  for (let a = anioActual - 18; a >= anioActual - 100; a--) formulario.anio.add(opcion(a, a));

  // Devuelve { fecha: "AAAA-MM-DD" } o { error: "..." }
  function leerNacimiento() {
    const dia = Number(formulario.dia.value);
    const mes = Number(formulario.mes.value);
    const anio = Number(formulario.anio.value);
    if (!dia || !mes || !anio) return { error: "Elige tu fecha de nacimiento completa." };
    const fecha = new Date(anio, mes - 1, dia);
    if (fecha.getMonth() !== mes - 1 || fecha.getDate() !== dia) {
      return { error: "Esa fecha no existe. Revisa el día y el mes." };
    }
    const hoy = new Date();
    let edad = hoy.getFullYear() - anio;
    if (hoy.getMonth() < mes - 1 || (hoy.getMonth() === mes - 1 && hoy.getDate() < dia)) edad--;
    if (edad < 18) return { error: "Debes ser mayor de 18 años para crear una cuenta." };
    const dos = n => String(n).padStart(2, "0");
    return { fecha: `${anio}-${dos(mes)}-${dos(dia)}` };
  }

  function mostrarMensaje(texto, tipo) {
    mensaje.textContent = texto;
    mensaje.className = "form-mensaje " + (tipo || "error");
    mensaje.hidden = !texto;
    // Reinicia la animación para que el aviso se note aunque ya estuviera visible
    mensaje.style.animation = "none";
    void mensaje.offsetWidth;
    mensaje.style.animation = "";
  }

  function cambiarModo(nuevo) {
    modo = nuevo;
    pestanas.forEach(p => p.setAttribute("aria-selected", String(p.dataset.modo === modo)));
    boton.textContent = textos[modo].boton;
    formulario.clave.autocomplete = textos[modo].clave;
    casillaEdad.hidden = modo !== "crear";
    campoNacimiento.hidden = modo !== "crear";
    ayudaClave.hidden = modo !== "crear";
    mostrarMensaje("");
  }
  pestanas.forEach(p => p.addEventListener("click", () => cambiarModo(p.dataset.modo)));

  function traducirError(error) {
    const texto = (error && error.message) || "";
    if (/invalid login credentials/i.test(texto)) return "Correo o contraseña incorrectos.";
    if (/already registered|already exists/i.test(texto)) return "Ya existe una cuenta con ese correo. Inicia sesión.";
    if (/email not confirmed/i.test(texto)) return "Falta confirmar tu correo. Revisa tu bandeja de entrada.";
    if (/password/i.test(texto)) return "La contraseña debe tener al menos 8 caracteres.";
    if (/rate limit|too many/i.test(texto)) return "Demasiados intentos. Espera unos minutos y vuelve a probar.";
    return "No pudimos completar la operación. Vuelve a intentarlo.";
  }

  function validar() {
    const correo = formulario.correo.value.trim();
    const clave = formulario.clave.value;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return "Escribe un correo válido.";
    if (clave.length < 8) return "La contraseña debe tener al menos 8 caracteres.";
    if (modo === "crear") {
      const nacimiento = leerNacimiento();
      if (nacimiento.error) return nacimiento.error;
      if (!formulario.edad.checked) {
        return "Para crear tu cuenta debes confirmar que eres mayor de 18 años.";
      }
    }
    return "";
  }

  formulario.addEventListener("submit", async evento => {
    evento.preventDefault();
    const problema = validar();
    if (problema) return mostrarMensaje(problema);
    if (!cliente) {
      return mostrarMensaje(
        "El ingreso todavía no está habilitado. Mientras tanto, puedes contratar tu plan por WhatsApp."
      );
    }

    const correo = formulario.correo.value.trim();
    const clave = formulario.clave.value;
    boton.disabled = true;
    boton.textContent = "Un momento…";
    mostrarMensaje("");

    try {
      if (modo === "crear") {
        const { data, error } = await cliente.auth.signUp({
          email: correo,
          password: clave,
          options: { data: { mayor_de_edad: true, fecha_nacimiento: leerNacimiento().fecha } }
        });
        if (error) throw error;
        if (!data.session) {
          mostrarMensaje("Te enviamos un correo para confirmar tu cuenta. Ábrelo y luego inicia sesión.", "ok");
          cambiarModoSilencioso("entrar");
        }
      } else {
        const { error } = await cliente.auth.signInWithPassword({ email: correo, password: clave });
        if (error) throw error;
      }
    } catch (error) {
      mostrarMensaje(traducirError(error));
    } finally {
      boton.disabled = false;
      boton.textContent = textos[modo].boton;
    }
  });

  // Cambia de pestaña sin borrar el mensaje que se acaba de mostrar
  function cambiarModoSilencioso(nuevo) {
    const texto = mensaje.textContent;
    const clase = mensaje.className;
    cambiarModo(nuevo);
    mensaje.textContent = texto;
    mensaje.className = clase;
    mensaje.hidden = !texto;
  }

  const fecha = valor =>
    valor ? new Date(valor).toLocaleDateString("es-PY", { day: "numeric", month: "long", year: "numeric" }) : "—";

  // Contacto por WhatsApp desde la cuenta: cada motivo lleva su mensaje ya escrito.
  // "vigente" cambia contratar por renovar cuando ya hay un plan activo.
  const sinPlan = document.getElementById("sinplan");
  function prepararContacto(correo, vigente) {
    const verbo = vigente ? "renovar" : "contratar";
    const mensajes = {
      semanal: `Hola, tengo una cuenta en EntreNos (${correo}) y quiero ${verbo} el plan Semanal (7 días, G. 70.000). ¿Cómo realizo el pago?`,
      mensual: `Hola, tengo una cuenta en EntreNos (${correo}) y quiero ${verbo} el plan Mensual (30 días, G. 220.000). ¿Cómo realizo el pago?`,
      consulta: `Hola, tengo una cuenta en EntreNos (${correo}) y quiero hacer una consulta.`
    };
    document.getElementById("motivo-semanal").textContent = vigente ? "Renovar con el plan semanal" : "Quiero el plan semanal";
    document.getElementById("motivo-mensual").textContent = vigente ? "Renovar con el plan mensual" : "Quiero el plan mensual";
    // Con el plan activo aparece el acceso directo para escribirle a Amara
    const amara = document.getElementById("cuenta-amara");
    if (amara) {
      amara.hidden = !vigente;
      amara.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hola, Amara. Soy ${correo} y ya tengo mi plan activo.`)}`;
      amara.target = "_blank";
      amara.rel = "noopener";
    }
    vistaCuenta.querySelectorAll("[data-motivo]").forEach(enlace => {
      enlace.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensajes[enlace.dataset.motivo])}`;
      enlace.target = "_blank";
      enlace.rel = "noopener";
    });
  }

  async function mostrarCuenta(usuario) {
    vistaFormulario.hidden = true;
    vistaCuenta.hidden = false;
    if (sinPlan) sinPlan.hidden = true;
    prepararContacto(usuario.email, false);
    titulo.innerHTML = "Tu <em>espacio privado</em>";
    document.getElementById("cuenta-correo").textContent = usuario.email;

    // Crea el perfil la primera vez. Si ya existe, la base lo rechaza y se ignora.
    const datos = usuario.user_metadata || {};
    if (datos.mayor_de_edad === true && datos.fecha_nacimiento) {
      await cliente.from("perfiles").insert({
        id: usuario.id,
        correo: usuario.email,
        mayor_de_edad: true,
        fecha_nacimiento: datos.fecha_nacimiento
      });
    }

    const { data } = await cliente
      .from("suscripciones")
      .select("plan, estado, vence_en")
      .order("creado_en", { ascending: false })
      .limit(1);
    const actual = data && data[0];
    const vigente = actual && actual.estado === "activa" && new Date(actual.vence_en) > new Date();
    document.getElementById("cuenta-plan").textContent = actual
      ? actual.plan.charAt(0).toUpperCase() + actual.plan.slice(1)
      : "Sin plan";
    document.getElementById("cuenta-estado").textContent = !actual
      ? "—"
      : vigente
        ? "Activa"
        : actual.estado === "activa"
          ? "Vencida"
          : actual.estado.charAt(0).toUpperCase() + actual.estado.slice(1);
    document.getElementById("cuenta-vence").textContent = actual ? fecha(actual.vence_en) : "—";
    prepararContacto(usuario.email, Boolean(vigente));
  }

  function mostrarFormulario() {
    vistaCuenta.hidden = true;
    vistaFormulario.hidden = false;
    if (sinPlan) sinPlan.hidden = false;
    titulo.innerHTML = "Entra a <em>tu espacio privado</em>";
  }

  const salir = document.getElementById("cuenta-salir");
  if (salir) salir.addEventListener("click", () => cliente && cliente.auth.signOut());

  if (cliente) {
    cliente.auth.onAuthStateChange((_evento, sesion) => {
      // Fuera del callback para no bloquear al cliente de autenticación
      setTimeout(() => (sesion ? mostrarCuenta(sesion.user) : mostrarFormulario()), 0);
    });
  }
})();
