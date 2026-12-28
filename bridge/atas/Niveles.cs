// Cálculo puro de niveles y sesiones. No conoce ATAS: así se prueba sin abrir la plataforma.
// Mismas ventanas y fórmulas que bridge/niveles-sesion.mjs y extension/niveles-main.js.
using System;
using System.Collections.Generic;

namespace NqAcademy
{
    public sealed class VelaN { public DateTime T; public decimal H, L, C; public List<KeyValuePair<decimal, decimal>> Perfil = new List<KeyValuePair<decimal, decimal>>(); }
    public sealed class Nivel { public string Nombre; public decimal Precio; public bool Parcial; }
    public sealed class Ventana { public string Nombre; public DateTime Ini, Fin; }
    public sealed class Contexto { public DateTime Dia, Previo; public bool Asia, Londres; public List<Ventana> Ventanas = new List<Ventana>(); }

    public static class Niveles
    {
        static readonly TimeZoneInfo NY = TimeZoneInfo.FindSystemTimeZoneById("Eastern Standard Time");
        // Copia de CIERRES (extension/niveles-main.js): minuto de cierre en NY, 0 = sin sesión.
        static readonly Dictionary<string, int> Cierres = new Dictionary<string, int> { { "2026-12-24", 795 }, { "2026-12-25", 0 }, { "2027-01-01", 0 }, { "2027-01-18", 780 }, { "2027-02-15", 780 }, { "2027-03-26", 0 }, { "2027-05-31", 780 }, { "2027-06-18", 780 }, { "2027-07-05", 780 }, { "2027-09-06", 780 }, { "2027-11-25", 780 }, { "2027-11-26", 795 }, { "2027-12-24", 0 } };
        static int Cierre(DateTime d) { int m; return Cierres.TryGetValue(d.ToString("yyyy-MM-dd"), out m) ? m : 960; }
        public static bool SinSesion(DateTime d) { return d.DayOfWeek == DayOfWeek.Saturday || d.DayOfWeek == DayOfWeek.Sunday || Cierre(d) == 0; }
        public static DateTime UtcNy(DateTime d, int min) { return TimeZoneInfo.ConvertTimeToUtc(DateTime.SpecifyKind(d.Date.AddMinutes(min), DateTimeKind.Unspecified), NY); }
        public static DateTime CierreUtc(DateTime d) { return UtcNy(d, Cierre(d)); }
        // Como Sesion, pero −1 en fin de semana, festivo o después de un cierre anticipado.
        public static int SesionAbierta(DateTime utc, out DateTime dia) { int s = Sesion(utc, out dia); return s < 0 || SinSesion(dia) || utc >= CierreUtc(dia) ? -1 : s; }
        public static DateTime HoraNy(DateTime utc) { return TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), NY); }

        public static Contexto Crear(DateTime utc)
        {
            DateTime ny = HoraNy(utc), dia = ny.Date; int min = ny.Hour * 60 + ny.Minute; bool asia = min >= 1080 || min < 180;
            if (min >= 1080) dia = dia.AddDays(1);
            // Fin de semana o festivo: se preparan los niveles de la próxima sesión, como si fuera su apertura de Asia.
            while (SinSesion(dia)) { dia = dia.AddDays(1); asia = true; }
            if (dia < new DateTime(2026, 12, 1) || dia > new DateTime(2027, 12, 31)) return null; // fuera del calendario comprobado
            DateTime prev = dia.AddDays(-1); while (SinSesion(prev)) prev = prev.AddDays(-1);
            var c = new Contexto { Dia = dia, Previo = prev, Asia = asia, Londres = !asia && min >= 555 };
            c.Ventanas.Add(new Ventana { Nombre = "NY", Ini = UtcNy(prev, 570), Fin = UtcNy(prev, Cierre(prev)) });
            c.Ventanas.Add(new Ventana { Nombre = "completa", Ini = UtcNy(prev.AddDays(-1), 1080), Fin = UtcNy(prev, 1020) });
            if (!asia) { c.Ventanas.Add(new Ventana { Nombre = "Asia", Ini = UtcNy(dia.AddDays(-1), 1080), Fin = UtcNy(dia, 180) }); if (c.Londres) c.Ventanas.Add(new Ventana { Nombre = "Londres", Ini = UtcNy(dia, 180), Fin = UtcNy(dia, 555) }); }
            return c;
        }
        static decimal Tick(decimal v) { return Math.Round(v * 4, MidpointRounding.AwayFromZero) / 4; }

        // «tf»: duración de la vela. Parcial: falta más de 10 minutos seguidos dentro de la ventana.
        public static List<Nivel> Calcular(IEnumerable<VelaN> velas, Contexto c, TimeSpan tf)
        {
            var sal = new List<Nivel>(); if (c == null) return sal; var lista = new List<VelaN>(velas); TimeSpan hueco = TimeSpan.FromMinutes(10);
            foreach (Ventana w in c.Ventanas)
            {
                decimal h = decimal.MinValue, l = decimal.MaxValue, cierre = 0, pv = 0, vol = 0; var perfil = new SortedDictionary<decimal, decimal>(); DateTime ultimo = w.Ini; bool parcial = false, hay = false;
                foreach (VelaN v in lista)
                {
                    if (v.T < w.Ini || v.T >= w.Fin || v.L <= 0) continue;
                    if (v.T - ultimo > hueco) parcial = true; ultimo = v.T + tf; hay = true; h = Math.Max(h, v.H); l = Math.Min(l, v.L); cierre = v.C;
                    foreach (var p in v.Perfil) { decimal q; perfil.TryGetValue(p.Key, out q); perfil[p.Key] = q + p.Value; pv += p.Key * p.Value; vol += p.Value; }
                }
                if (!hay) continue; if (w.Fin - ultimo > hueco) parcial = true;
                Action<string, decimal> poner = (n, x) => sal.Add(new Nivel { Nombre = n, Precio = x, Parcial = parcial });
                if (w.Nombre == "NY")
                {
                    poner("PDH", h); poner("PDL", l); poner("PDC", cierre);
                    if (vol > 0) { decimal poc = 0, mx = -1; foreach (var p in perfil) if (p.Value > mx) { mx = p.Value; poc = p.Key; } poner("VWAP", pv / vol); poner("POC", poc); } // empate: el precio menor
                    decimal pi = (h + l + cierre) / 3; poner("Pivote", Tick(pi)); poner("R1", Tick(2 * pi - l)); poner("S1", Tick(2 * pi - h));
                }
                else if (w.Nombre == "completa") { if (c.Asia) { poner("Sesión completa High", h); poner("Sesión completa Low", l); } }
                else { poner(w.Nombre + " High", h); poner(w.Nombre + " Low", l); }
            }
            return sal;
        }

        // Varios gráficos del mismo símbolo comparten niveles: el que tiene poco historial no borra los del completo. Solo un cambio de sesión empieza de cero; si nadie los renueva se conservan y se marcan.
        static int Valor(List<Nivel> l) { int v = 0; foreach (Nivel n in l) v += n.Parcial ? 1 : 100; return v; }
        public static string Clave(DateTime utc) { Contexto c = Crear(utc); return c == null ? "" : c.Dia.ToString("yyyy-MM-dd") + (c.Asia ? " Asia" : c.Londres ? " Londres cerrada" : " Londres"); }
        public static bool Reemplaza(List<Nivel> antes, string claveAntes, List<Nivel> nuevo, string clave) { return antes == null || claveAntes != clave || Valor(nuevo) >= Valor(antes); }
        // Minutos sin renovarse, o 0 si están al día (hasta 2 minutos).
        public static int Viejo(DateTime puesto, DateTime utc) { double m = (utc - puesto).TotalMinutes; return m > 2 ? (int)m : 0; }

        // Sesión que contiene el instante: 0 Asia 18:00–03:00, 1 Londres 03:00–09:30, 2 Nueva York 09:30–16:00 (hora de Nueva York); −1 fuera.
        public static int Sesion(DateTime utc, out DateTime dia)
        {
            DateTime n = TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), NY); int m = n.Hour * 60 + n.Minute; dia = m >= 1080 ? n.Date.AddDays(1) : n.Date;
            return m >= 1080 || m < 180 ? 0 : m < 570 ? 1 : m < 960 ? 2 : -1;
        }
    }
}
