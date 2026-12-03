using System.Collections.Concurrent;
using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;

namespace Vagalume.Infra.Services.Busca;

public static class TextoVaga
{
    private static readonly ConcurrentDictionary<string, Regex> _cacheTermos = new();
    private static readonly Regex _tags = new("<[^>]+>", RegexOptions.Compiled);
    private static readonly Regex _espacos = new(@"\s+", RegexOptions.Compiled);

    private static readonly string[][] _gruposSinonimos =
    [
        [".net", "dotnet", "c#", "csharp", "asp.net", "aspnet"],
        ["javascript", "js"],
        ["typescript", "ts"],
        ["react", "reactjs", "react.js"],
        ["node", "nodejs", "node.js"],
        ["vue", "vuejs", "vue.js"],
        ["next", "nextjs", "next.js"],
        ["postgres", "postgresql"],
        ["mongo", "mongodb"],
        ["k8s", "kubernetes"],
        ["backend", "back-end", "back end"],
        ["frontend", "front-end", "front end"],
        ["fullstack", "full-stack", "full stack"],
        ["pleno", "mid-level", "mid level"],
        ["junior", "jr"],
        ["senior", "sr"],
        ["remoto", "remote", "home office", "anywhere"],
        ["hibrido", "hybrid"],
        ["presencial", "on-site", "onsite"],
        ["sao paulo", "sp"],
        ["rio de janeiro", "rj"],
        ["belo horizonte", "bh"],
        ["curitiba", "pr"],
        ["porto alegre", "rs"],
        ["florianopolis", "sc"],
        ["brasilia", "df"],
        ["brasil", "brazil"]
    ];

    private static readonly Dictionary<string, string[]> _mapaSinonimos = ConstruirMapaSinonimos();

    private static Dictionary<string, string[]> ConstruirMapaSinonimos()
    {
        var mapa = new Dictionary<string, string[]>(StringComparer.Ordinal);
        foreach (var grupo in _gruposSinonimos)
        {
            foreach (var termo in grupo)
                mapa[termo] = grupo;
        }
        return mapa;
    }

    public static string RemoverAcentos(string texto)
    {
        var decomposto = texto.Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(decomposto.Length);
        foreach (var ch in decomposto)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(ch) != UnicodeCategory.NonSpacingMark)
                sb.Append(ch);
        }
        return sb.ToString().Normalize(NormalizationForm.FormC);
    }

    public static string Normalizar(string? texto)
    {
        if (string.IsNullOrWhiteSpace(texto))
            return string.Empty;
        var semAcento = RemoverAcentos(texto).ToLowerInvariant();
        return _espacos.Replace(semAcento, " ").Trim();
    }

    public static string LimparHtml(string? html)
    {
        if (string.IsNullOrWhiteSpace(html))
            return string.Empty;
        var decodificado = System.Net.WebUtility.HtmlDecode(html);
        var semTags = _tags.Replace(decodificado, " ");
        var semEntidades = System.Net.WebUtility.HtmlDecode(semTags);
        return _espacos.Replace(semEntidades, " ").Trim();
    }

    public static bool ContemTermo(string textoNormalizado, string? termo)
    {
        var t = Normalizar(termo);
        if (t.Length == 0 || textoNormalizado.Length == 0)
            return false;

        var regex = _cacheTermos.GetOrAdd(t, chave =>
        {
            var prefixo = char.IsLetterOrDigit(chave[0]) ? "(?<![a-z0-9])" : "";
            var sufixo = char.IsLetterOrDigit(chave[^1]) ? "(?![a-z0-9])" : "";
            return new Regex(prefixo + Regex.Escape(chave) + sufixo, RegexOptions.Compiled | RegexOptions.CultureInvariant);
        });

        return regex.IsMatch(textoNormalizado);
    }

    public static bool ContemTermoComSinonimos(string textoNormalizado, string? termo)
    {
        var t = Normalizar(termo);
        if (t.Length == 0 || textoNormalizado.Length == 0)
            return false;

        if (_mapaSinonimos.TryGetValue(t, out var grupo))
            return grupo.Any(s => ContemTermo(textoNormalizado, s));

        return ContemTermo(textoNormalizado, t);
    }

    public static string NormalizarUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url))
            return string.Empty;

        if (!Uri.TryCreate(url.Trim(), UriKind.Absolute, out var uri))
            return url.Trim().ToLowerInvariant();

        var host = uri.Host.ToLowerInvariant();
        var path = uri.AbsolutePath.TrimEnd('/');
        if (path.Length == 0)
            path = "/";

        var query = string.Empty;
        if (!string.IsNullOrEmpty(uri.Query))
        {
            var pares = uri.Query.TrimStart('?')
                .Split('&', StringSplitOptions.RemoveEmptyEntries)
                .Where(p => !EhParametroDeRastreio(p))
                .Select(p => p.ToLowerInvariant())
                .OrderBy(p => p, StringComparer.Ordinal);

            var juntos = string.Join("&", pares);
            if (juntos.Length > 0)
                query = "?" + juntos;
        }

        return $"{uri.Scheme.ToLowerInvariant()}://{host}{path}{query}";
    }

    private static bool EhParametroDeRastreio(string parametro)
    {
        var chave = parametro.Split('=')[0].ToLowerInvariant();
        return chave.StartsWith("utm_", StringComparison.Ordinal)
            || chave is "gh_src" or "gclid" or "fbclid" or "ref" or "source" or "lever-origin" or "lever-source";
    }

    public static string HashDedup(string empresa, string titulo, string? localizacao)
    {
        var chave = $"{Normalizar(empresa)}|{Normalizar(titulo)}|{Normalizar(localizacao)}";
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(chave));
        return Convert.ToHexStringLower(bytes);
    }
}
