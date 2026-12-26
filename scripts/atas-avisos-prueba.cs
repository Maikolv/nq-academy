// Prueba de Avisos.cs y Niveles.cs. La ejecuta scripts/atas.test.mjs en Windows.
using System; using System.Collections.Generic; using NqAcademy;
public static class P
{
    static int fallos; static void Es(object a, object b, string q) { if (!Equals(a, b)) { fallos++; Console.WriteLine("FALLA " + q + ": " + a + " != " + b); } }
    static DateTime Mx(int d, int h, int m) { return new DateTime(2026, 12, d, h, m, 0, DateTimeKind.Utc).AddHours(6); }
    public static int Main()
    {
        var n = new List<Nivel> { new Nivel { Nombre = "PDH", Precio = 100 }, new Nivel { Nombre = "Pivote", Precio = 102 }, new Nivel { Nombre = "R1", Precio = 200 } }; var a = new Avisos(); var t = Mx(28, 9, 0);
        Es(a.Nivel(t, 90, n, 5), null, "lejos"); Es(a.Nivel(t, 96, n, 5), "Cerca de PDH 100.00", "toca uno"); Es(a.Nivel(t, 97, n, 5), "Cerca de Pivote 102.00", "toca el otro");
        Es(a.Nivel(t.AddMinutes(20), 97, n, 5), null, "sin alejarse no repite"); a.Nivel(t.AddMinutes(21), 60, n, 5); Es(a.Nivel(t.AddMinutes(22), 96, n, 5), "Cerca de PDH 100.00", "se rearma");
        a.Nivel(t.AddMinutes(23), 60, n, 5); Es(a.Nivel(t.AddMinutes(24), 96, n, 5), null, "antes de 15 minutos no repite"); Es(a.Nivel(t, 200, n, 5), null, "R1 no suena");
        Es(new Avisos().Nivel(Mx(28, 3, 0), 100, n, 5), null, "de noche no suena"); Es(new Avisos().Nivel(Mx(28, 18, 0), 100, n, 1), "Cerca de PDH 100.00", "en Asia suena");
        Es(a.Hora(Mx(28, 8, 24)), null, "falta mucho"); Es(a.Hora(Mx(28, 8, 26)), "Abre Nueva York en 4 min", "apertura"); Es(a.Hora(Mx(28, 8, 27)), null, "solo una vez");
        Es(a.Hora(Mx(28, 14, 51)), "Cierra Nueva York en 9 min", "cierre"); Es(a.Hora(Mx(27, 16, 56)), "Abre Asia en 4 min", "Asia del domingo"); Es(new Avisos().Hora(Mx(25, 8, 26)), null, "Navidad");
        DateTime d; Es(Niveles.SesionAbierta(Mx(26, 9, 0), out d), -1, "sábado"); Es(Niveles.SesionAbierta(Mx(24, 12, 30), out d), -1, "cierre anticipado"); Es(Niveles.SesionAbierta(Mx(28, 9, 0), out d), 2, "NY"); Es(Niveles.SesionAbierta(Mx(27, 17, 30), out d), 0, "Asia");
        Console.WriteLine(fallos == 0 ? "BIEN" : fallos + " fallos"); return fallos;
    }
}
