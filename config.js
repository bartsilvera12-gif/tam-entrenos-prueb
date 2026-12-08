// Conexión con Supabase. Mientras estos valores estén vacíos, el formulario
// de acceso se muestra pero avisa que el ingreso todavía no está habilitado.
// La clave "anon" es pública por diseño; la clave service_role NUNCA va aquí.
window.ENTRENOS_CONFIG = {
  supabaseUrl: "https://api.neura.com.py",
  supabaseAnonKey: "",
  schema: "entrenos"
};
