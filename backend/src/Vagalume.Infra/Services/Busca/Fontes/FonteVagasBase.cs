using System.Net;
using System.Text.Json;
using AngleSharp.Dom;
using AngleSharp.Html.Dom;
using AngleSharp.Html.Parser;
using Microsoft.Extensions.Options;
using Vagalume.Domain.Abstractions;
using Vagalume.Domain.Busca;
using Vagalume.Domain.Entities;
using Vagalume.Domain.Enums;

namespace Vagalume.Infra.Services.Busca.Fontes;

public abstract class FonteVagasBase : IFonteVagas
{
    private const int MaxTentativasHttp = 3;
    protected readonly HttpClient Http;

    protected FonteVagasBase(IHttpClientFactory factory)
        => Http = factory.CreateClient(BuscaHttp.ClientName);

    public abstract FonteTipo Tipo { get; }
    public abstract string NomePadrao { get; }

    public abstract Task<IReadOnlyList<VagaColetada>> BuscarAsync(FonteBusca fonte, PerfilBusca perfil, CancellationToken ct = default);

    public virtual Task<IReadOnlyList<VagaColetada>> BuscarAsync(
        FonteBusca fonte,
        PerfilBusca perfil,
        IReadOnlySet<string>? urlsConhecidas,
        CancellationToken ct = default)
        => BuscarAsync(fonte, perfil, ct);

    protected virtual int DelayBaseRetryMs => 500;

    protected async Task<HttpResponseMessage> EnviarComRetryAsync(
        Func<HttpRequestMessage> criarRequisicao,
        HttpCompletionOption completion,
        CancellationToken ct)
    {
        for (var tentativa = 1; ; tentativa++)
        {
            using var req = criarRequisicao();
            var resp = await Http.SendAsync(req, completion, ct);

            if (resp.IsSuccessStatusCode || tentativa >= MaxTentativasHttp || !EhErroTransitorio(resp.StatusCode))
                return resp;

            var espera = CalcularEsperaRetry(resp, tentativa);
            resp.Dispose();
            if (espera > TimeSpan.Zero)
                await Task.Delay(espera, ct);
        }
    }

    private static bool EhErroTransitorio(HttpStatusCode status)
        => status is HttpStatusCode.TooManyRequests
            or HttpStatusCode.BadGateway
            or HttpStatusCode.ServiceUnavailable
            or HttpStatusCode.GatewayTimeout;

    private TimeSpan CalcularEsperaRetry(HttpResponseMessage resp, int tentativa)
    {
        if (DelayBaseRetryMs <= 0)
            return TimeSpan.Zero;

        if (resp.Headers.RetryAfter?.Delta is { } delta && delta > TimeSpan.Zero)
            return delta > TimeSpan.FromSeconds(10) ? TimeSpan.FromSeconds(10) : delta;

        var backoffMs = DelayBaseRetryMs * (1 << (tentativa - 1));
        var jitterMs = Random.Shared.Next(0, Math.Max(1, backoffMs / 2));
        return TimeSpan.FromMilliseconds(Math.Min(10_000, backoffMs + jitterMs));
    }

    protected async Task<JsonDocument> ObterJsonAsync(string url, CancellationToken ct)
    {
        using var resp = await EnviarComRetryAsync(() =>
        {
            var req = new HttpRequestMessage(HttpMethod.Get, url);
            req.Headers.TryAddWithoutValidation("Accept", "application/json");
            return req;
        }, HttpCompletionOption.ResponseHeadersRead, ct);
        resp.EnsureSuccessStatusCode();

        await using var stream = await resp.Content.ReadAsStreamAsync(ct);
        return await JsonDocument.ParseAsync(stream, cancellationToken: ct);
    }

    protected static string? Texto(JsonElement el, string prop)
        => el.TryGetProperty(prop, out var v) && v.ValueKind == JsonValueKind.String
            ? v.GetString()
            : null;

    protected static string? AninhadoTexto(JsonElement el, string prop, string subprop)
        => el.TryGetProperty(prop, out var sub) && sub.ValueKind == JsonValueKind.Object
            ? Texto(sub, subprop)
            : null;

    protected static DateTime? Data(JsonElement el, string prop)
    {
        var s = Texto(el, prop);
        return DateTime.TryParse(s, System.Globalization.CultureInfo.InvariantCulture,
            System.Globalization.DateTimeStyles.AdjustToUniversal | System.Globalization.DateTimeStyles.AssumeUniversal,
            out var dt) ? dt : null;
    }

    // Garante as vagas mais recentes primeiro; itens sem data vão para o fim.
    protected static IReadOnlyList<VagaColetada> OrdenarPorRecencia(IEnumerable<VagaColetada> vagas)
        => vagas.OrderByDescending(v => v.PublicadaEm ?? DateTime.MinValue).ToList();
}

public abstract class ScraperFonteBase : FonteVagasBase
{
    protected readonly ScrapingOptions Options;

    protected ScraperFonteBase(IHttpClientFactory factory, IOptions<ScrapingOptions> options)
        : base(factory)
        => Options = options.Value;

    protected IEnumerable<string> TermosDeBusca(PerfilBusca perfil)
    {
        var termos = perfil.PalavrasChave
            .Concat(perfil.Tecnologias)
            .Where(t => !string.IsNullOrWhiteSpace(t))
            .Select(t => t.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(Math.Max(1, Options.MaxTermos))
            .ToList();

        return termos;
    }

    protected override int DelayBaseRetryMs => Options.DelayMs;

    protected Task EsperarAsync(CancellationToken ct)
    {
        if (Options.DelayMs <= 0)
            return Task.CompletedTask;

        var variacao = Math.Max(1, Options.DelayMs / 4);
        var delayComJitter = Math.Max(0, Options.DelayMs + Random.Shared.Next(-variacao, variacao + 1));
        return Task.Delay(delayComJitter, ct);
    }

    protected async Task<IHtmlDocument> ObterHtmlAsync(string url, CancellationToken ct)
    {
        using var resp = await EnviarComRetryAsync(() =>
        {
            var req = new HttpRequestMessage(HttpMethod.Get, url);
            req.Headers.TryAddWithoutValidation("User-Agent", Options.UserAgent);
            req.Headers.TryAddWithoutValidation("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8");
            req.Headers.TryAddWithoutValidation("Accept-Language", "pt-BR,pt;q=0.9,en;q=0.8");
            return req;
        }, HttpCompletionOption.ResponseContentRead, ct);
        resp.EnsureSuccessStatusCode();
        var html = await resp.Content.ReadAsStringAsync(ct);

        var parser = new HtmlParser();
        return await parser.ParseDocumentAsync(html, ct);
    }
}
