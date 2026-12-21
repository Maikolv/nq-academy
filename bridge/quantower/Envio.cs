// Envío al puente local. No conoce Quantower: así se prueba sin abrir la plataforma.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Net.Http;
using System.Text;
using System.Threading;

namespace NqAcademy
{
    public sealed class Envio : IDisposable
    {
        const int Tope = 20000, Lote = 2000; // con el puente cerrado se conservan como mucho estas operaciones
        static readonly DateTime Epoca = new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        readonly object llave = new object();
        readonly List<string> cola = new List<string>();
        readonly HttpClient http;
        readonly string url, simbolo, contrato;
        readonly Func<List<string>> historial, libro;
        readonly Action<string> aviso;
        readonly Timer reloj;
        readonly Semaphore turno; // un solo emisor por puerto y símbolo en todo el equipo: la estrategia y el indicador no envían a la vez
        bool dueno;
        int ocupado, fallos;
        bool conectado, parado;
        DateTime esperar = DateTime.MinValue;

        // El destino es siempre este equipo: solo se elige el puerto.
        public Envio(int puerto, string simbolo, string contrato, Func<List<string>> historial, Func<List<string>> libro, Action<string> aviso, int cadaMs)
        {
            url = "http://127.0.0.1:" + puerto.ToString(CultureInfo.InvariantCulture) + "/push";
            this.simbolo = simbolo; this.contrato = Contrato(contrato); this.historial = historial; this.libro = libro; this.aviso = aviso;
            http = new HttpClient(new HttpClientHandler { UseProxy = false, AllowAutoRedirect = false }) { Timeout = TimeSpan.FromSeconds(5) };
            turno = new Semaphore(1, 1, "NqAcademyPuente-" + puerto.ToString(CultureInfo.InvariantCulture) + "-" + simbolo);
            reloj = new Timer(Pulso, null, cadaMs, cadaMs);
        }

        // NQ, MNQ, ES o MES con cualquier vencimiento (NQZ6, /MNQ...). Otro instrumento devuelve null.
        public static string Simbolo(string nombre)
        {
            string s = (nombre ?? "").Trim().TrimStart('/', '@', 'F', '.').ToUpperInvariant();
            foreach (string r in new[] { "MNQ", "MES", "NQ", "ES" })
                if (s.StartsWith(r, StringComparison.Ordinal) && (s.Length == r.Length || !char.IsLetter(s[r.Length]) || (s.Length > r.Length + 1 && "FGHJKMNQUVXZ".IndexOf(s[r.Length]) >= 0 && char.IsDigit(s[r.Length + 1])))) return r;
            return null;
        }
        // Nombre del contrato tal como lo da Quantower (NQH7, MNQH27…), solo letras, cifras, punto y barra.
        public static string Contrato(string nombre) { var b = new StringBuilder(); foreach (char ch in (nombre ?? "").ToUpperInvariant()) if (char.IsLetterOrDigit(ch) || ch == '.' || ch == '/') b.Append(ch); return b.ToString(); }
        // Name puede ser solo «MNQ». Se acepta únicamente un código explícito y no contradictorio
        // de Name/Id/Description; nunca se deduce mes/año del calendario o del precio.
        // Sin código inequívoco se conserva la raíz: la grabación continúa y las alertas se bloquean.
        public static string ContratoReal(string raiz, params string[] campos)
        {
            if (raiz != "NQ" && raiz != "MNQ" && raiz != "ES" && raiz != "MES") return null;
            string unico = null;
            foreach (string campo in campos ?? new string[0])
            {
                string texto = (campo ?? "").ToUpperInvariant();
                for (int i = 0; i + raiz.Length + 1 < texto.Length; i++)
                {
                    if (i > 0 && char.IsLetterOrDigit(texto[i - 1])) continue;
                    if (string.CompareOrdinal(texto, i, raiz, 0, raiz.Length) != 0) continue;
                    int mes = i + raiz.Length, fin = mes + 1;
                    if ("FGHJKMNQUVXZ".IndexOf(texto[mes]) < 0) continue;
                    while (fin < texto.Length && texto[fin] >= '0' && texto[fin] <= '9') fin++;
                    if (fin == mes + 1 || fin - mes - 1 > 4 || fin < texto.Length && char.IsLetterOrDigit(texto[fin])) continue;
                    string candidato = texto.Substring(i, fin - i);
                    if (unico != null && unico != candidato) return raiz;
                    unico = candidato;
                }
            }
            return unico ?? raiz;
        }
        static string N(double v) { return v.ToString("0.########", CultureInfo.InvariantCulture); }
        public static long Ms(DateTime t) { return (long)((t.Kind == DateTimeKind.Local ? t.ToUniversalTime() : t) - Epoca).TotalMilliseconds; }

        public static string Vela(string s, string k, DateTime t, double o, double h, double l, double c, double v)
        {
            return "{\"type\":\"bar\",\"symbol\":\"" + s + "\",\"contract\":\"" + Contrato(k) + "\",\"t\":" + Ms(t).ToString(CultureInfo.InvariantCulture) + ",\"o\":" + N(o) + ",\"h\":" + N(h) + ",\"l\":" + N(l) + ",\"c\":" + N(c) + ",\"v\":" + N(v) + "}";
        }
        public static string Libro(string s, string k, DateTime t, IEnumerable<double[]> compras, IEnumerable<double[]> ventas)
        {
            return "{\"type\":\"book\",\"symbol\":\"" + s + "\",\"contract\":\"" + Contrato(k) + "\",\"time\":" + Ms(t).ToString(CultureInfo.InvariantCulture) + ",\"bids\":[" + Niveles(compras) + "],\"asks\":[" + Niveles(ventas) + "]}";
        }
        static string Niveles(IEnumerable<double[]> filas)
        {
            var b = new StringBuilder(); foreach (double[] f in filas) { if (b.Length > 0) b.Append(','); b.Append('[').Append(N(f[0])).Append(',').Append(N(f[1])).Append(']'); } return b.ToString();
        }
        // lado: 'B' compra agresiva, 'A' venta agresiva
        public void Operacion(DateTime t, double precio, double cantidad, char lado, string contratoActual = null)
        {
            string linea = "{\"type\":\"trade\",\"symbol\":\"" + simbolo + "\",\"contract\":\"" + Contrato(contratoActual ?? contrato) + "\",\"price\":" + N(precio) + ",\"size\":" + N(cantidad) + ",\"side\":\"" + lado + "\",\"time\":" + Ms(t).ToString(CultureInfo.InvariantCulture) + "}";
            lock (llave) { if (cola.Count >= Tope) cola.RemoveRange(0, Lote); cola.Add(linea); }
        }

        // Una llamada a Quantower (historial o libro) puede no volver nunca si el proveedor se cae: el 17-dic dejó la estrategia en «Working» sin enviar 7 horas.
        // Pasado este tiempo la ronda atascada se abandona y la siguiente continúa sin ese paso.
        const long Atasco = 60 * TimeSpan.TicksPerSecond;
        int ronda; long desde; string paso = ""; bool sinHistorial; DateTime sinLibro = DateTime.MinValue;

        void Pulso(object _)
        {
            if (parado || DateTime.UtcNow < esperar) return;
            if (Interlocked.Exchange(ref ocupado, 1) == 1)
            {
                if (DateTime.UtcNow.Ticks - Interlocked.Read(ref desde) < Atasco) return;
                if (paso == "historial") sinHistorial = true; else if (paso == "libro") sinLibro = DateTime.UtcNow.AddMinutes(5);
                aviso("Quantower no respondió en 60 s al pedir «" + paso + "». Sigo enviando sin ese paso.");
            }
            int yo = Interlocked.Increment(ref ronda); Interlocked.Exchange(ref desde, DateTime.UtcNow.Ticks);
            try
            {
                if (!dueno && !(dueno = turno.WaitOne(0))) return; // ya envía otro; si se detiene, este toma el relevo
                if (!conectado)
                {
                    int n = 0;
                    if (sinHistorial) sinHistorial = false; // tras un atasco se conecta sin historial y se conserva la cola
                    else
                    {
                        // Al conectar o reconectar, el historial ya incluye lo ocurrido durante el corte: las operaciones en cola se descartan para no contarlas dos veces.
                        paso = "historial"; List<string> h = historial(); if (yo != ronda) return;
                        paso = "envío"; Enviar(h); n = h.Count;
                        lock (llave) cola.Clear();
                    }
                    conectado = true; fallos = 0; aviso("Conectado al puente: " + n + " velas enviadas.");
                }
                paso = "envío";
                List<string> lote;
                do
                {
                    lock (llave) { lote = cola.GetRange(0, Math.Min(Lote, cola.Count)); cola.RemoveRange(0, lote.Count); }
                    Enviar(lote);
                } while (lote.Count == Lote);
                if (DateTime.UtcNow < sinLibro) return;
                paso = "libro"; List<string> l = libro(); if (yo != ronda) return;
                paso = "envío"; Enviar(l);
            }
            catch (Exception e)
            {
                if (parado || yo != ronda) return;
                if (fallos == 0) aviso("No llego al puente en " + url + ". Ábrelo y me conecto solo. " + e.GetBaseException().Message);
                conectado = false; esperar = DateTime.UtcNow.AddSeconds(Math.Min(30, 1 << Math.Min(5, ++fallos)));
            }
            finally { if (yo == ronda) Interlocked.Exchange(ref ocupado, 0); }
        }
        void Enviar(List<string> lineas)
        {
            if (lineas == null || lineas.Count == 0) return;
            using (var cuerpo = new StringContent(string.Join("\n", lineas), Encoding.UTF8, "text/plain"))
            using (HttpResponseMessage r = http.PostAsync(url, cuerpo).GetAwaiter().GetResult()) r.EnsureSuccessStatusCode();
        }
        public void Dispose() { parado = true; reloj.Dispose(); http.Dispose(); if (dueno) { dueno = false; try { turno.Release(); } catch (SemaphoreFullException) { } } turno.Dispose(); }
    }
}
