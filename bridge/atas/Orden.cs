// Calcula una orden para que la persona la copie y la envíe. Solo aritmética: no conoce cuentas ni puede enviar nada.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace NqAcademy
{
    public sealed class ReglasOrden { public decimal StopPts = 20, R = 2, Riesgo = 100, Costo = 2, LimiteDia = 200, PerdidaHoy = 0; public int Max = 3; }
    public sealed class Orden { public bool Largo; public int Contratos; public decimal Entrada, SL, TP, Pierde, Gana; public string Nivel, Estorbo, Motivo; }

    public static class Ordenes
    {
        public static decimal ValorPunto(string raiz) { return raiz == "MNQ" ? 2 : raiz == "NQ" ? 20 : 0; } // el stop en puntos es del Nasdaq: no vale para ES ni MES
        static decimal Tick(decimal v) { return Math.Round(v * 4, MidpointRounding.AwayFromZero) / 4; }

        // Largo en el nivel de abajo o corto en el de arriba. Contratos hacia abajo; si no cabe ninguno, no hay orden.
        public static Orden Preparar(bool largo, string raiz, decimal precio, List<Nivel> niveles, ReglasOrden r)
        {
            decimal pv = ValorPunto(raiz); if (pv == 0) return new Orden { Largo = largo, Motivo = "solo para NQ y MNQ" };
            if (r.StopPts <= 0 || r.R <= 0 || r.Riesgo <= 0 || r.Costo < 0 || r.PerdidaHoy < 0 || r.Max < 1) return new Orden { Largo = largo, Motivo = "revisa los ajustes del panel" };
            Nivel n = largo ? niveles.Where(v => v.Precio <= precio).OrderByDescending(v => v.Precio).FirstOrDefault() : niveles.Where(v => v.Precio > precio).OrderBy(v => v.Precio).FirstOrDefault();
            if (n == null) return new Orden { Largo = largo, Motivo = "sin nivel de ese lado" };
            int d = largo ? 1 : -1; decimal stop = Math.Ceiling(r.StopPts * 4) / 4, meta = Tick(stop * r.R), quedan = r.LimiteDia - r.PerdidaHoy;
            var o = new Orden { Largo = largo, Nivel = n.Nombre, Entrada = Tick(n.Precio) }; o.SL = o.Entrada - d * stop; o.TP = o.Entrada + d * meta;
            decimal uno = stop * pv + r.Costo;
            if (quedan < uno) { o.Motivo = "un contrato pasaría tu límite del día"; return o; }
            o.Contratos = (int)Math.Min(r.Max, Math.Floor(Math.Min(r.Riesgo, quedan) / uno));
            if (o.Contratos < 1) { o.Motivo = "un contrato arriesga $" + uno.ToString("0", CultureInfo.InvariantCulture) + " y tu tope es $" + r.Riesgo.ToString("0", CultureInfo.InvariantCulture); return o; }
            o.Pierde = o.Contratos * uno; o.Gana = o.Contratos * (meta * pv - r.Costo);
            // Otro nivel antes de 1.5R puede frenar el precio: se avisa, no se decide.
            Nivel e = niveles.Where(v => d * (v.Precio - o.Entrada) > 1 && d * (v.Precio - o.Entrada) < stop * 1.5m).OrderBy(v => d * v.Precio).FirstOrDefault();
            o.Estorbo = e == null ? null : e.Nombre; return o;
        }
    }
}
