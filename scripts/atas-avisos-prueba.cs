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
        Es(new Avisos().Nivel(Mx(28, 3, 0), 100, n, 1), "Cerca de PDH 100.00", "en Londres suena"); Es(new Avisos().Nivel(Mx(28, 23, 30), 100, n, 1), "Cerca de PDH 100.00", "Asia de noche suena"); Es(new Avisos().Nivel(Mx(28, 15, 30), 100, n, 1), null, "entre el cierre y Asia no suena"); Es(new Avisos().Nivel(Mx(28, 18, 0), 100, n, 1), "Cerca de PDH 100.00", "en Asia suena");
        Es(a.Hora(Mx(28, 8, 24)), null, "falta mucho"); Es(a.Hora(Mx(28, 8, 26)), "Abre Nueva York en 4 min", "apertura"); Es(a.Hora(Mx(28, 8, 27)), null, "solo una vez");
        Es(a.Hora(Mx(28, 14, 51)), "Cierra Nueva York en 9 min", "cierre"); Es(a.Hora(Mx(27, 16, 56)), "Abre Asia en 4 min", "Asia del domingo"); Es(new Avisos().Hora(Mx(25, 8, 26)), null, "Navidad"); Es(a.Hora(Mx(28, 1, 56)), "Abre Londres en 4 min", "Londres");
        var cinco = new List<Nivel> { n[0], n[1] }; var uno = new List<Nivel>(); var pa = new List<Nivel> { new Nivel { Nombre = "PDH", Precio = 1, Parcial = true }, n[1] };
        string k = Niveles.Clave(t);
        Es(Niveles.Reemplaza(null, null, uno, k), true, "primera lista"); Es(Niveles.Reemplaza(cinco, k, uno, k), false, "un gráfico corto no borra los niveles"); Es(Niveles.Reemplaza(cinco, k, pa, k), false, "parcial no pisa a completa");
        Es(Niveles.Reemplaza(uno, k, cinco, k), true, "la completa entra"); Es(Niveles.Reemplaza(cinco, k, cinco, k), true, "la misma se renueva"); Es(Niveles.Reemplaza(cinco, k, uno, Niveles.Clave(Mx(28, 17, 1))), true, "otra sesión empieza de cero");
        Es(Niveles.Clave(Mx(28, 1, 59)) == Niveles.Clave(Mx(28, 2, 1)), false, "Asia y Londres"); Es(Niveles.Clave(Mx(28, 9, 0)), Niveles.Clave(Mx(28, 14, 0)), "misma sesión"); Es(Niveles.Viejo(t, t.AddMinutes(1)), 0, "al día"); Es(Niveles.Viejo(t, t.AddMinutes(7)), 7, "vieja");
        // Horario de verano de Nueva York (14-mar-2027): abre a las 07:30 de México, Asia a las 16:00 y Londres a las 01:00.
        Func<int, int, int, int, DateTime> M27 = (mes, dia, h, m) => new DateTime(2027, mes, dia, h, m, 0, DateTimeKind.Utc).AddHours(6);
        Es(new Avisos().Hora(M27(3, 12, 8, 26)), "Abre Nueva York en 4 min", "12-mar"); Es(new Avisos().Hora(M27(3, 15, 7, 26)), "Abre Nueva York en 4 min", "15-mar"); Es(new Avisos().Hora(M27(1, 1, 8, 26)), null, "Año Nuevo");
        Es(Avisos.EnHorario(M27(3, 12, 14, 59)), true, "12-mar antes del cierre"); Es(Avisos.EnHorario(M27(3, 15, 14, 1)), false, "15-mar tras el cierre"); Es(Avisos.EnHorario(M27(3, 15, 15, 56)), true, "15-mar antes de Asia");
        Es(Niveles.Crear(M27(3, 12, 1, 30)).Asia, true, "12-mar 01:30"); Es(Niveles.Crear(M27(3, 15, 1, 30)).Asia, false, "15-mar 01:30"); Es(Niveles.Crear(M27(3, 15, 7, 14)).Londres, false, "15-mar Londres abierta"); Es(Niveles.Crear(M27(3, 15, 7, 15)).Londres, true, "15-mar Londres cerrada");
        DateTime d; Es(Niveles.SesionAbierta(Mx(26, 9, 0), out d), -1, "sábado"); Es(Niveles.SesionAbierta(Mx(24, 12, 30), out d), -1, "cierre anticipado"); Es(Niveles.SesionAbierta(Mx(28, 9, 0), out d), 2, "NY"); Es(Niveles.SesionAbierta(Mx(27, 17, 30), out d), 0, "Asia");
        Console.WriteLine(fallos == 0 ? "BIEN" : fallos + " fallos"); return fallos;
    }
}
