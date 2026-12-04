using Vagalume.Domain.Busca;
using Vagalume.Domain.Entities;
using Vagalume.Domain.Enums;

namespace Vagalume.Infra.Services.Busca;

public static class NormalizadorVaga
{
    public static VagaColetada Normalizar(VagaColetada cru, FonteBusca fonte)
    {
        var empresa = string.IsNullOrWhiteSpace(cru.Empresa) ? fonte.NomeEmpresa : cru.Empresa;
        var descricao = TextoVaga.LimparHtml(cru.Descricao);

        var modalidade = cru.Modalidade != ModalidadeVaga.NaoInformado
            ? cru.Modalidade
            : InferirModalidade(cru.Localizacao, cru.Titulo, descricao);

        var nivel = cru.Nivel != NivelVaga.NaoInformado
            ? cru.Nivel
            : InferirNivel(cru.Titulo, descricao);

        return cru with
        {
            Titulo = cru.Titulo.Trim(),
            Empresa = empresa?.Trim(),
            Localizacao = string.IsNullOrWhiteSpace(cru.Localizacao) ? null : cru.Localizacao.Trim(),
            Descricao = Trim(descricao, 20000),
            Modalidade = modalidade,
            Nivel = nivel
        };
    }

    private static ModalidadeVaga InferirModalidade(string? localizacao, string? titulo, string? descricao)
    {
        var alvo = TextoVaga.Normalizar($"{localizacao} {titulo}");
        if (Contem(alvo, "remoto", "remote", "home office", "anywhere", "remote-first"))
            return ModalidadeVaga.Remoto;
        if (Contem(alvo, "hibrido", "hybrid"))
            return ModalidadeVaga.Hibrido;
        if (Contem(alvo, "presencial", "on-site", "onsite", "in-office", "in person"))
            return ModalidadeVaga.Presencial;

        var corpo = TextoVaga.Normalizar(descricao);
        if (Contem(corpo, "remoto", "remote", "home office"))
            return ModalidadeVaga.Remoto;

        return ModalidadeVaga.NaoInformado;
    }

    private static NivelVaga InferirNivel(string? titulo, string? descricao)
    {
        var alvo = TextoVaga.Normalizar(titulo);
        if (Contem(alvo, "junior", "jr", "estagio", "estagiario", "intern", "internship", "trainee"))
            return NivelVaga.Junior;
        if (Contem(alvo, "pleno", "mid-level", "mid level", "pl"))
            return NivelVaga.Pleno;
        if (Contem(alvo, "senior", "sr", "especialista", "staff", "lead", "principal"))
            return NivelVaga.Senior;

        var corpo = TextoVaga.Normalizar(descricao);
        if (string.IsNullOrEmpty(corpo))
            return NivelVaga.NaoInformado;

        // No corpo da descrição, só inferimos nível se houver um único nível sem ambiguidade,
        // evitando falso positivo quando a descrição cita a equipe ("trabalhar com devs junior e senior").
        var temJunior = Contem(corpo, "junior", "estagio", "internship");
        var temPleno = Contem(corpo, "pleno", "mid-level", "mid level");
        var temSenior = Contem(corpo, "senior") && !MencionaSeniorApenasComoParceiro(corpo);

        var encontrados = (temJunior ? 1 : 0) + (temPleno ? 1 : 0) + (temSenior ? 1 : 0);
        if (encontrados != 1)
            return NivelVaga.NaoInformado;

        if (temJunior) return NivelVaga.Junior;
        if (temPleno) return NivelVaga.Pleno;
        return NivelVaga.Senior;
    }

    private static bool MencionaSeniorApenasComoParceiro(string corpo)
        => corpo.Contains("reportara ao", StringComparison.Ordinal)
            || corpo.Contains("reportar ao", StringComparison.Ordinal)
            || corpo.Contains("junto a devs senior", StringComparison.Ordinal)
            || corpo.Contains("com devs senior", StringComparison.Ordinal)
            || corpo.Contains("lideranca senior", StringComparison.Ordinal);

    private static bool Contem(string texto, params string[] termos)
        => termos.Any(t => TextoVaga.ContemTermo(texto, t));

    private static string? Trim(string? texto, int max)
        => texto is null || texto.Length <= max ? texto : texto[..max];
}
