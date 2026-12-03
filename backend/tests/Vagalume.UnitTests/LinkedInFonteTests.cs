using System.Net;
using Microsoft.Extensions.Options;
using Vagalume.Domain.Entities;
using Vagalume.Domain.Enums;
using Vagalume.Infra.Services.Busca;
using Vagalume.Infra.Services.Busca.Fontes;
using Vagalume.UnitTests.Support;
using Xunit;

namespace Vagalume.UnitTests;

public class LinkedInFonteTests
{
    private static LinkedInFonte CriarFonte(StubHttpMessageHandler handler, int janelaDias = 7, int? janelaHoras = null)
    {
        var factory = new StubHttpClientFactory(handler);
        var options = Options.Create(new ScrapingOptions
        {
            DelayMs = 0,
            MaxPaginas = 1,
            MaxColeta = 100,
            MaxTermos = 1,
            JanelaPublicacaoDias = janelaDias,
            JanelaPublicacaoHoras = janelaHoras,
            UserAgent = "test-agent"
        });
        return new LinkedInFonte(factory, options);
    }

    [Theory]
    [InlineData(7, "f_TPR=r604800")]
    [InlineData(1, "f_TPR=r86400")]
    public async Task BuscarAsync_EnviaJanelaDePublicacaoEOrdenaPorMaisRecentes(int janelaDias, string esperado)
    {
        var handler = StubHttpMessageHandler.Html("<html></html>");
        var fonte = CriarFonte(handler, janelaDias);

        var perfil = new PerfilBusca { PalavrasChave = new List<string> { "developer" } };
        await fonte.BuscarAsync(new FonteBusca { Tipo = FonteTipo.LinkedIn }, perfil);

        Assert.NotNull(handler.UltimaRequisicao);
        Assert.Contains(esperado, handler.UltimaRequisicao!.Query);
        Assert.Contains("sortBy=DD", handler.UltimaRequisicao!.Query);
    }

    [Fact]
    public async Task BuscarAsync_JanelaEmHoras_TemPrioridadeSobreDias()
    {
        var handler = StubHttpMessageHandler.Html("<html></html>");
        var fonte = CriarFonte(handler, janelaDias: 7, janelaHoras: 2);

        var perfil = new PerfilBusca { PalavrasChave = new List<string> { "developer" } };
        await fonte.BuscarAsync(new FonteBusca { Tipo = FonteTipo.LinkedIn }, perfil);

        Assert.NotNull(handler.UltimaRequisicao);
        Assert.Contains("f_TPR=r7200", handler.UltimaRequisicao!.Query);
    }

    [Fact]
    public async Task BuscarAsync_ModalidadesNoPerfil_EnviaFiltroFwt()
    {
        var handler = StubHttpMessageHandler.Html("<html></html>");
        var fonte = CriarFonte(handler);

        var perfil = new PerfilBusca
        {
            PalavrasChave = new List<string> { "developer" },
            Modalidades = new List<ModalidadeVaga> { ModalidadeVaga.Remoto, ModalidadeVaga.Hibrido }
        };
        await fonte.BuscarAsync(new FonteBusca { Tipo = FonteTipo.LinkedIn }, perfil);

        Assert.NotNull(handler.UltimaRequisicao);
        Assert.Contains("f_WT=2%2C3", handler.UltimaRequisicao!.Query);
    }

    [Fact]
    public async Task BuscarAsync_ErroHttpSemColeta_PropagaExcecaoEmLinkedInCathoEInfoJobs()
    {
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.TooManyRequests));
        var factory = new StubHttpClientFactory(handler);
        var options = Options.Create(new ScrapingOptions { DelayMs = 0, MaxPaginas = 1, MaxTermos = 1 });
        var perfil = new PerfilBusca { PalavrasChave = new List<string> { "developer" } };

        await Assert.ThrowsAsync<HttpRequestException>(() =>
            new LinkedInFonte(factory, options).BuscarAsync(new FonteBusca { Tipo = FonteTipo.LinkedIn }, perfil));
        await Assert.ThrowsAsync<HttpRequestException>(() =>
            new CathoFonte(factory, options).BuscarAsync(new FonteBusca { Tipo = FonteTipo.Catho }, perfil));
        await Assert.ThrowsAsync<HttpRequestException>(() =>
            new InfoJobsFonte(factory, options).BuscarAsync(new FonteBusca { Tipo = FonteTipo.InfoJobs }, perfil));
    }
}
