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
  static Envio Nuevo(Func<List<string>> h, Func<List<string>> l, List<string> avisos, Receptor r, int puerto, string raiz = "MNQ") {
    var e = new Envio(puerto, raiz, raiz + "H7", h, l, s => { lock(avisos) avisos.Add(s); }, Timeout.Infinite);
    ((HttpClient)typeof(Envio).GetField("http", Privado).GetValue(e)).Dispose();
    Poner(e, "http", new HttpClient(r)); return e;
  }
  static void Esperar(Func<bool> listo, string mensaje) { var fin = DateTime.UtcNow.AddSeconds(3); while (!listo() && DateTime.UtcNow < fin) Thread.Sleep(5); Afirmar(listo(), mensaje); }
  static bool Activa(Envio e, string campo) { return (bool)typeof(Envio).GetField(campo, Privado).GetValue(e); }
  static void Probar(bool atascaHistorial, int puerto) {
    var entra = new ManualResetEventSlim(false); var sale = new ManualResetEventSlim(false);
    var receptor = new Receptor(); var avisos = new List<string>(); int libros = 0;
    Func<List<string>> historial = () => { if (atascaHistorial) { entra.Set(); sale.Wait(); } return new List<string> { "historial-viejo" }; };
    Func<List<string>> libro = () => { Interlocked.Increment(ref libros); if (!atascaHistorial) { entra.Set(); sale.Wait(); } return new List<string> { "libro-viejo" }; };
    using (var envio = Nuevo(historial, libro, avisos, receptor, puerto)) {
      Pulso(envio);
      Afirmar(entra.Wait(3000), "No entró al paso bloqueado");
      // La operación llega ANTES de los 60 s; no necesita esperar al vigilante.
      envio.Operacion(DateTime.UtcNow, 100, 1, 'B'); Pulso(envio);
      Afirmar(receptor.Mensajes.Exists(s => s.Contains("\"type\":\"trade\"")), "Consulta bloqueó operaciones antes de 60 s");
      Poner(envio, atascaHistorial ? "hDesde" : "bDesde", DateTime.UtcNow.AddSeconds(-61).Ticks); Pulso(envio);
      Afirmar(avisos.Exists(s => s.Contains("60 s")), "No diagnosticó el atasco");
      sale.Set(); Esperar(() => !Activa(envio, atascaHistorial ? "hActiva" : "bActiva"), "La consulta no terminó");
      envio.Operacion(DateTime.UtcNow, 101, 1, 'A'); Pulso(envio);
      Afirmar(receptor.Mensajes.Exists(s => s.Contains("\"price\":101")), "Historial tardío borró operaciones");
    }
    entra.Dispose(); sale.Dispose();
  }
  class ReceptorConCorte : Receptor {
    public readonly List<string> Intentos = new List<string>();
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage m, CancellationToken c) {
      lock(Intentos) Intentos.Add(string.Join("",m.Headers.GetValues("X-NQA-Lote")));
      if(Intentos.Count == 1) return Task.FromResult(new HttpResponseMessage(HttpStatusCode.ServiceUnavailable));
      return base.SendAsync(m,c);
    }
  }
  static void ProbarCuatro(int puerto) {
    using(var salir = new ManualResetEventSlim(false)) {
      var envios = new List<Envio>(); var receptores = new List<ReceptorConCorte>();
      try {
        foreach(string raiz in new[]{"NQ","MNQ","ES","MES"}) {
          var r = new ReceptorConCorte(); var avisos = new List<string>();
          var e = Nuevo(() => { salir.Wait(); return new List<string>{"historial"}; }, () => null, avisos, r, puerto, raiz);
          envios.Add(e); receptores.Add(r); Pulso(e);
          for(int i=0;i<4000;i++) e.Operacion(DateTime.UtcNow,100,1,'B');
          Pulso(e); // primer lote falla; queda pendiente, no se pierde ni se vacía la cola
        }
        for(int i=0;i<envios.Count;i++) {
          var e=envios[i];var r=receptores[i];Poner(e,"esperar",DateTime.MinValue);Pulso(e);
          Afirmar(r.Intentos[0]==r.Intentos[1],"El reintento perdió identidad idempotente");
          int n=0;foreach(string b in r.Mensajes) foreach(string l in b.Split('\n')) if(l.Contains("\"type\":\"trade\"")) n++;
          Afirmar(n==4000,"Se perdieron operaciones de la ráfaga de uno de los cuatro contratos");
        }
        salir.Set();foreach(var e in envios) { Esperar(()=>!Activa(e,"hActiva"),"Historial no finalizó");e.Operacion(DateTime.UtcNow,101,1,'A');Pulso(e); }
        Console.WriteLine("OK cuatro contratos: rafaga, consulta bloqueada y reintento sin vaciar cola");
      } finally { salir.Set();foreach(var e in envios)e.Dispose(); }
    }
  }
  // El puente no contesta: el hilo que recibe operaciones (el de la plataforma) nunca espera y la cola tiene tope.
  class ReceptorColgado : HttpMessageHandler {
    public readonly ManualResetEventSlim Entro = new ManualResetEventSlim(false); public readonly TaskCompletionSource<HttpResponseMessage> Fin = new TaskCompletionSource<HttpResponseMessage>();
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage m, CancellationToken c) { Entro.Set(); return Fin.Task; }
  }
  static void ProbarColgado(int puerto) {
    using (var real = new Envio(puerto, "MNQ", "MNQH7", () => null, () => null, s => { }, Timeout.Infinite)) Afirmar(((HttpClient)typeof(Envio).GetField("http", Privado).GetValue(real)).Timeout <= TimeSpan.FromSeconds(5), "Espera de red sin límite corto");
    var r = new ReceptorColgado(); var e = Nuevo(() => null, () => null, new List<string>(), new Receptor(), puerto + 1); Poner(e, "http", new HttpClient(r));
    e.Operacion(DateTime.UtcNow, 100, 1, 'B'); var hilo = new Thread(() => Pulso(e)); hilo.Start(); Afirmar(r.Entro.Wait(3000), "No llegó a enviar");
    var reloj = System.Diagnostics.Stopwatch.StartNew(); long peor = 0; for (int i = 0; i < 25000; i++) { long a = reloj.ElapsedMilliseconds; e.Operacion(DateTime.UtcNow, 100, 1, 'B'); peor = Math.Max(peor, reloj.ElapsedMilliseconds - a); }
    int cola = ((List<string>)typeof(Envio).GetField("cola", Privado).GetValue(e)).Count; Afirmar(hilo.IsAlive, "El envío no estaba colgado"); Afirmar(peor < 1000, "Una operación esperó " + peor + " ms"); Afirmar(cola <= 20000, "Cola sin tope: " + cola);
    r.Fin.SetResult(new HttpResponseMessage(HttpStatusCode.OK)); Afirmar(hilo.Join(3000), "El envío no terminó"); e.Dispose();
    Console.WriteLine("OK puente colgado: la plataforma no espera y la cola tiene tope");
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
      int p = 30000 + new Random().Next(10000);Console.WriteLine("Inicio historial aislado"); Probar(true, p);Console.WriteLine("Inicio libro aislado"); Probar(false, p + 1); ProbarVencimientos(p + 2); ProbarCuatro(p + 3); ProbarColgado(p + 4);
      Console.WriteLine("OK historial, libro, cola, ronda vieja y recuperación; umbral original 60 s"); return 0;
    } catch (Exception e) { Console.Error.WriteLine(e); return 1; }
  }
}
