// Decide cuándo suena una alarma. No conoce ATAS: se prueba sin abrir la plataforma.
using System;
using System.Collections.Generic;
using System.Linq;

namespace NqAcademy
{
    public sealed class Avisos
    {
        static readonly HashSet<string> Suenan = new HashSet<string> { "PDH", "PDL", "PDC", "Pivote", "VWAP", "Asia High", "Asia Low", "Londres High", "Londres Low" };
        readonly Dictionary<string, DateTime> dados = new Dictionary<string, DateTime>(); readonly HashSet<string> lejos = new HashSet<string>(); readonly HashSet<string> horas = new HashSet<string>();

        // Hora de Nueva York: suena en las tres sesiones, de cinco minutos antes de Asia al cierre de Nueva York.
        public static bool EnHorario(DateTime utc) { double m = Niveles.HoraNy(utc).TimeOfDay.TotalMinutes; return m < 960 || m >= 1075; }

        // Un aviso por nivel; vuelve a armarse cuando el precio se aleja cuatro veces la distancia y pasan 15 minutos.
        public string Nivel(DateTime utc, decimal precio, IEnumerable<Nivel> niveles, decimal cerca)
        {
            var toca = new List<string>(); bool suena = EnHorario(utc);
            foreach (Nivel n in niveles)
            {
                if (!Suenan.Contains(n.Nombre)) continue; string k = n.Nombre + n.Precio; decimal d = Math.Abs(precio - n.Precio); DateTime t;
                if (d > cerca * 4) lejos.Add(k);
                if (d > cerca || dados.TryGetValue(k, out t) && (!lejos.Contains(k) || utc - t < TimeSpan.FromMinutes(15))) continue;
                if (!suena) continue; dados[k] = utc; lejos.Remove(k); toca.Add(n.Nombre + " " + n.Precio.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture));
            }
            return toca.Count == 0 ? null : "Cerca de " + string.Join(" y ", toca);
        }

        // Cinco minutos antes de Asia, de Londres y de Nueva York, y diez antes del cierre.
        public string Hora(DateTime utc)
        {
            foreach (var h in Momentos(utc))
            {
                double falta = (h.Item2 - utc).TotalMinutes; string k = h.Item1 + h.Item2.Ticks;
                if (falta > 0 && falta <= h.Item3 && horas.Add(k)) return h.Item1 + " en " + Math.Ceiling(falta) + " min";
            }
            return null;
        }

        public static List<Tuple<string, DateTime, int>> Momentos(DateTime utc)
        {
            var s = new List<Tuple<string, DateTime, int>>();
            for (int i = 0; i < 6; i++)
            {
                DateTime d = utc.AddHours(-6).Date.AddDays(i); if (Niveles.SinSesion(d)) continue;
                s.Add(Tuple.Create("Abre Asia", Niveles.UtcNy(d.AddDays(-1), 1080), 5)); s.Add(Tuple.Create("Abre Londres", Niveles.UtcNy(d, 180), 5)); s.Add(Tuple.Create("Abre Nueva York", Niveles.UtcNy(d, 570), 5)); s.Add(Tuple.Create("Cierra Nueva York", Niveles.CierreUtc(d), 10));
            }
            return s.Where(x => x.Item2 > utc).OrderBy(x => x.Item2).ToList();
        }
    }
}
