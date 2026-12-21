// Arnés sintético: compila el Envio.cs original sin cambiarlo, sin Quantower ni red.
// Simula 61 s transcurridos modificando SOLO el reloj privado de la instancia de prueba.
using System;
using System.Collections.Generic;
using System.Net;
using System.Net.Http;
using System.Reflection;
using System.Threading;
using System.Threading.Tasks;
using NqAcademy;
class EnvioHarness {
  const BindingFlags Privado = BindingFlags.NonPublic | BindingFlags.Instance;
  class Receptor : HttpMessageHandler {
    public readonly List<string> Mensajes = new List<string>();
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage m, CancellationToken c) {
      lock (Mensajes) Mensajes.Add(m.Content.ReadAsStringAsync().GetAwaiter().GetResult());
      return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent("{\"accepted\":1}") });
    }
  }
  static void Afirmar(bool x, string m) { if (!x) throw new Exception(m); }
  static void Poner(Envio e, string n, object v) { typeof(Envio).GetField(n, Privado).SetValue(e, v); }
  static void Pulso(Envio e) { typeof(Envio).GetMethod("Pulso", Privado).Invoke(e, new object[] { null }); }
  static Envio Nuevo(Func<List<string>> h, Func<List<string>> l, List<string> avisos, Receptor r, int puerto) {
    var e = new Envio(puerto, "MNQ", "MNQH7", h, l, s => avisos.Add(s), Timeout.Infinite);
    ((HttpClient)typeof(Envio).GetField("http", Privado).GetValue(e)).Dispose();
    Poner(e, "http", new HttpClient(r)); return e;
  }
  static void Probar(bool atascaHistorial, int puerto) {
    var entra = new ManualResetEventSlim(false); var sale = new ManualResetEventSlim(false);
    var receptor = new Receptor(); var avisos = new List<string>(); int libros = 0;
    Func<List<string>> historial = () => { if (atascaHistorial) { entra.Set(); sale.Wait(); } return new List<string> { "historial-viejo" }; };
    Func<List<string>> libro = () => { Interlocked.Increment(ref libros); if (!atascaHistorial) { entra.Set(); sale.Wait(); } return new List<string> { "libro-viejo" }; };
    using (var envio = Nuevo(historial, libro, avisos, receptor, puerto)) {
      var hilo = new Thread(() => Pulso(envio)); hilo.IsBackground = true; hilo.Start();
      Afirmar(entra.Wait(3000), "No entró al paso bloqueado");
      Poner(envio, "desde", DateTime.UtcNow.AddSeconds(-61).Ticks);
      envio.Operacion(DateTime.UtcNow, 100, 1, 'B'); Pulso(envio);
      Afirmar(avisos.Exists(s => s.Contains("60 s")), "No avisó del atasco");
      Afirmar(receptor.Mensajes.Exists(s => s.Contains("\"type\":\"trade\"")), "Perdió la operación en cola al recuperar");
      int n = receptor.Mensajes.Count; sale.Set(); Afirmar(hilo.Join(3000), "No salió el paso viejo");
      Afirmar(receptor.Mensajes.Count == n, "La ronda vieja envió tras ser abandonada");
      if (!atascaHistorial) {
        envio.Operacion(DateTime.UtcNow, 101, 1, 'A'); Pulso(envio);
        Afirmar(libros == 1, "No respetó los cinco minutos sin libro");
        Poner(envio, "sinLibro", DateTime.MinValue); Pulso(envio);
        Afirmar(libros == 2, "No recuperó el libro al terminar la espera");
      }
    }
    entra.Dispose(); sale.Dispose();
  }
  static void ProbarVencimientos(int puerto) {
    foreach (string raiz in new[] { "NQ", "MNQ", "ES", "MES" }) {
      string real = Envio.ContratoReal(raiz, raiz, raiz + "H7.CME", "Front Month for " + raiz + " - " + raiz + "H7.CME");
      Afirmar(real == raiz + "H7", "Perdió el vencimiento explícito de " + raiz);
      Afirmar(Envio.ContratoReal(raiz, "@" + raiz + "H27.CME", null) == raiz + "H27", "Perdió año de dos cifras");
      Afirmar(Envio.ContratoReal(raiz, raiz, raiz + ".CME", "Futuro continuo") == raiz, "Inventó un vencimiento");
      Afirmar(Envio.ContratoReal(raiz, raiz + "H7", raiz + "M7") == raiz, "Aceptó vencimientos contradictorios");
      Afirmar(Envio.ContratoReal(raiz, "X" + raiz + "H7", raiz + "H712345", raiz + "H7CME") == raiz, "Aceptó un código parcial");
      Afirmar(Envio.Vela(raiz, real, DateTime.UtcNow, 100, 101, 99, 100, 1).Contains("\"contract\":\"" + real + "\""), "Historial sin vencimiento");
      Afirmar(Envio.Libro(raiz, real, DateTime.UtcNow, new[] { new double[] {100, 1} }, new[] { new double[] {101, 1} }).Contains("\"contract\":\"" + real + "\""), "Libro sin vencimiento");
    }
    Afirmar(Envio.ContratoReal("ES", "MESH7", "NQH7") == "ES", "Confundió micro, grande o índices");
    Afirmar(Envio.ContratoReal("MNQ", "MNQ 03-2027") == "MNQ", "Dedujo el vencimiento del calendario");
    var receptor = new Receptor(); var avisos = new List<string>();
    using (var e = Nuevo(() => new List<string>(), () => null, avisos, receptor, puerto)) {
      Pulso(e); // establece la conexión sintética antes de añadir operaciones
      e.Operacion(DateTime.UtcNow, 100, 1, 'B', Envio.ContratoReal("MNQ", "MNQ", "MNQH7.CME")); Pulso(e);
      e.Operacion(DateTime.UtcNow, 101, 2, 'A', Envio.ContratoReal("MNQ", "MNQ", "MNQM7.CME")); Pulso(e);
      Afirmar(receptor.Mensajes.Exists(m => m.Contains("\"contract\":\"MNQH7\"") && m.Contains("\"price\":100,\"size\":1")), "Trade sin contrato o cambió precio/cantidad");
      Afirmar(receptor.Mensajes.Exists(m => m.Contains("\"contract\":\"MNQM7\"") && m.Contains("\"price\":101,\"size\":2")), "Conservó el vencimiento anterior en el trade");
    }
    Console.WriteLine("OK vencimientos reales: nombre/id/descripcion, cuatro raices y cambio de contrato");
  }
  static int Main() {
    try {
      long umbral = (long)typeof(Envio).GetField("Atasco", BindingFlags.NonPublic | BindingFlags.Static).GetRawConstantValue();
      Afirmar(umbral == 60 * TimeSpan.TicksPerSecond, "Se alteró el umbral de producción");
      int p = 30000 + new Random().Next(10000); Probar(true, p); Probar(false, p + 1); ProbarVencimientos(p + 2);
      Console.WriteLine("OK historial, libro, cola, ronda vieja y recuperación; umbral original 60 s"); return 0;
    } catch (Exception e) { Console.Error.WriteLine(e); return 1; }
  }
}
