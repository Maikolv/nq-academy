// Operaciones grandes y velocidad de la cinta. No conoce ATAS: se prueba sin abrir la plataforma. shortcut: umbrales sin calibrar; revisar con la fase 8.
using System;
using System.Collections.Generic;
using System.Linq;

namespace NqAcademy
{
    public sealed class Grande { public DateTime Hora, Bolsa; public decimal Precio, Tamano; public bool Compra; }
    public sealed class Cinta
    {
        readonly object candado = new object(); readonly List<Grande> grandes = new List<Grande>(); readonly Queue<Tuple<long, decimal, decimal>> seg = new Queue<Tuple<long, decimal, decimal>>(); Grande act; long s0; decimal b, a;
        static long Seg(DateTime t) { return t.Ticks / TimeSpan.TicksPerSecond; }
        // Una orden grande llega partida, a veces en varias entregas: se suma lo que trae la misma hora de la bolsa y el mismo lado.
        public void Poner(DateTime utc, DateTime bolsa, decimal precio, decimal tam, bool compra, decimal minimo)
        {
            if (tam <= 0 || precio <= 0) return;
            lock (candado)
            {
                long s = Seg(utc); if (s > s0) { if (b + a > 0) seg.Enqueue(Tuple.Create(s0, b, a)); s0 = s; b = a = 0; while (seg.Count > 0 && seg.Peek().Item1 < s - 300) seg.Dequeue(); } if (compra) b += tam; else a += tam;
                if (act != null && act.Bolsa == bolsa && act.Compra == compra) { act.Tamano += tam; act.Precio = precio; } else act = new Grande { Hora = utc, Bolsa = bolsa, Precio = precio, Tamano = tam, Compra = compra };
                if (act.Tamano >= minimo && (grandes.Count == 0 || grandes[grandes.Count - 1] != act)) { grandes.Add(act); if (grandes.Count > 400) grandes.RemoveAt(0); }
            }
        }
        public List<Grande> Grandes(DateTime utc, int minutos) { lock (candado) return grandes.Where(g => g.Hora > utc.AddMinutes(-minutos)).Reverse().ToList(); }
        // Contratos por segundo (compra, venta) de los últimos segundos.
        public decimal[] Por(DateTime utc, int segundos)
        {
            lock (candado) { long d = Seg(utc) - segundos; decimal c = s0 > d ? b : 0, v = s0 > d ? a : 0; foreach (var x in seg) if (x.Item1 > d) { c += x.Item2; v += x.Item3; } return new[] { c / segundos, v / segundos }; }
        }
        // Veces la velocidad normal de los últimos cinco minutos, o -1 si aún no hay dos minutos de datos.
        public decimal Veces(DateTime utc)
        {
            long primero; lock (candado) primero = seg.Count > 0 ? seg.Peek().Item1 : s0; int hay = (int)Math.Min(300, Seg(utc) - primero); if (primero == 0 || hay < 120) return -1; decimal[] n = Por(utc, hay), h = Por(utc, 10); return n[0] + n[1] == 0 ? -1 : (h[0] + h[1]) / (n[0] + n[1]);
        }
        public void Vaciar() { lock (candado) { grandes.Clear(); seg.Clear(); act = null; s0 = 0; b = a = 0; } }
        public static string Ritmo(decimal v) { return v < 0 ? "JUNTANDO DATOS" : v >= 3 ? "MUY RÁPIDA" : v >= 1.8m ? "RÁPIDA" : v <= .4m ? "MUY LENTA" : "NORMAL"; }
    }
}
