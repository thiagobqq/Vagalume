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

    [Fact]
    public async Task BuscarAsync_RetryEm429_RecuperaNaTentativaSeguinte()
    {
        var tentativas = 0;
        var handler = new StubHttpMessageHandler(_ =>
        {
            tentativas++;
            if (tentativas == 1)
                return new HttpResponseMessage(HttpStatusCode.TooManyRequests);
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent("<html></html>", System.Text.Encoding.UTF8, "text/html")
            };
        });

        var fonte = CriarFonte(handler);
        var perfil = new PerfilBusca { PalavrasChave = new List<string> { "developer" } };

        var vagas = await fonte.BuscarAsync(new FonteBusca { Tipo = FonteTipo.LinkedIn }, perfil);

        Assert.Empty(vagas);
        Assert.Equal(2, tentativas);
    }

    [Fact]
    public async Task BuscarAsync_UrlJaConhecida_PulaDownloadDeDetalhes()
    {
        const string listagem = """
            <html><body>
              <div class="base-search-card" data-entity-urn="urn:li:jobPosting:111">
                <a class="base-card__full-link" href="https://www.linkedin.com/jobs/view/111?trackingId=abc"></a>
                <h3 class="base-search-card__title">Dev Conhecida</h3>
                <h4 class="base-search-card__subtitle">Empresa A</h4>
              </div>
              <div class="base-search-card" data-entity-urn="urn:li:jobPosting:222">
                <a class="base-card__full-link" href="https://www.linkedin.com/jobs/view/222?trackingId=def"></a>
                <h3 class="base-search-card__title">Dev Nova</h3>
                <h4 class="base-search-card__subtitle">Empresa B</h4>
              </div>
            </body></html>
            """;

        var handler = new StubHttpMessageHandler(req =>
        {
            var html = req.RequestUri!.AbsolutePath.Contains("jobPosting/222")
                ? "<html><div class='show-more-less-html__markup'>Descricao da vaga 222</div></html>"
                : listagem;
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(html, System.Text.Encoding.UTF8, "text/html")
            };
        });

        var fonte = CriarFonte(handler);
        var conhecidas = new HashSet<string>(StringComparer.Ordinal)
        {
            TextoVaga.NormalizarUrl("https://www.linkedin.com/jobs/view/111")
        };

        var vagas = await fonte.BuscarAsync(
            new FonteBusca { Tipo = FonteTipo.LinkedIn },
            new PerfilBusca { PalavrasChave = new List<string> { "dev" } },
            conhecidas);

        Assert.Equal(2, vagas.Count);
        Assert.DoesNotContain(handler.Requisicoes, u => u.AbsolutePath.Contains("jobPosting/111"));
        Assert.Contains(handler.Requisicoes, u => u.AbsolutePath.Contains("jobPosting/222"));
    }
}
