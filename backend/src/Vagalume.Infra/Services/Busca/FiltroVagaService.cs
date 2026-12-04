using Vagalume.Domain.Busca;
using Vagalume.Domain.Entities;
using Vagalume.Domain.Enums;

namespace Vagalume.Infra.Services.Busca;

public class FiltroVagaService
{
    public bool Aprovar(VagaColetada vaga, PerfilBusca perfil, bool estrito = true)
    {
        var texto = TextoVaga.Normalizar(
            $"{vaga.Titulo} {vaga.Empresa} {vaga.Localizacao} {vaga.Descricao}");

        // exclusões têm prioridade
        if (perfil.ExcluirPalavras.Any(t => TextoVaga.ContemTermo(texto, t)))
            return false;

        var palavras = perfil.PalavrasChave
            .Where(t => !string.IsNullOrWhiteSpace(t))
            .ToList();
        var tecnologias = perfil.Tecnologias
            .Where(t => !string.IsNullOrWhiteSpace(t))
            .ToList();

        if (!AprovarTermos(texto, palavras, tecnologias, perfil.Combina))
            return false;

        if (estrito && perfil.Niveis.Count > 0 && vaga.Nivel != NivelVaga.NaoInformado && !perfil.Niveis.Contains(vaga.Nivel))
            return false;

        if (estrito && perfil.Modalidades.Count > 0 && vaga.Modalidade != ModalidadeVaga.NaoInformado && !perfil.Modalidades.Contains(vaga.Modalidade))
            return false;

        if (!string.IsNullOrWhiteSpace(perfil.Localizacao) && !EhRemotaAceita(vaga, perfil))
        {
            var alvo = TextoVaga.Normalizar(vaga.Localizacao);
            var desejada = TextoVaga.Normalizar(perfil.Localizacao);
            var casouLocal = alvo.Contains(desejada, StringComparison.Ordinal)
                || TextoVaga.ContemTermoComSinonimos(alvo, desejada);
            if (!casouLocal)
                return false;
        }

        return true;
    }

    private static bool AprovarTermos(string texto, List<string> palavras, List<string> tecnologias, CombinaCriterio combina)
    {
        if (palavras.Count == 0 && tecnologias.Count == 0)
            return true;

        if (combina == CombinaCriterio.Qualquer)
            return palavras.Concat(tecnologias).Any(t => TextoVaga.ContemTermoComSinonimos(texto, t));

        // CombinaCriterio.Todos:
        // Se ambos os grupos existem, exige ao menos 1 cargo/palavra-chave E ao menos 1 tecnologia.
        // Se apenas um grupo foi preenchido, exige todos os termos daquele grupo.
        if (palavras.Count > 0 && tecnologias.Count > 0)
        {
            var casouPalavra = palavras.Any(t => TextoVaga.ContemTermoComSinonimos(texto, t));
            var casouTec = tecnologias.Any(t => TextoVaga.ContemTermoComSinonimos(texto, t));
            return casouPalavra && casouTec;
        }

        var unico = palavras.Count > 0 ? palavras : tecnologias;
        return unico.All(t => TextoVaga.ContemTermoComSinonimos(texto, t));
    }

    private static bool EhRemotaAceita(VagaColetada vaga, PerfilBusca perfil)
        => vaga.Modalidade == ModalidadeVaga.Remoto
            && (perfil.Modalidades.Count == 0 || perfil.Modalidades.Contains(ModalidadeVaga.Remoto));
}
