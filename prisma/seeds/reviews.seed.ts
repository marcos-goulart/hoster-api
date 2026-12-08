import { prisma } from "../../src/config/prisma";

export interface ReviewSeedData {
  userName: string;
  userAvatar: string;
  rating: number;
  stayDate: string;
  comment: string;
}

export const reviewsByHotel: Record<string, ReviewSeedData[]> = {
  "Copacabana Palace Grand Luxury": [
    {
      "userName": "Mariana Souza Goulart",
      "userAvatar": "https://i.pravatar.cc/150?img=1",
      "rating": 5,
      "stayDate": "Outubro de 2026",
      "comment": "Experiência cinematográfica! O serviço de praia e o café da manhã na pérgula da piscina são incomparáveis."
    },
    {
      "userName": "Thiago Albuquerque",
      "userAvatar": "https://i.pravatar.cc/150?img=12",
      "rating": 5,
      "stayDate": "Setembro de 2026",
      "comment": "Cama incrivelmente confortável, funcionários educadíssimos e vista deslumbrante do nascer do sol em Copacabana."
    }
  ],
  "Fasano São Paulo Jardins": [
    {
      "userName": "Felipe Meneghel",
      "userAvatar": "https://i.pravatar.cc/150?img=8",
      "rating": 5,
      "stayDate": "Setembro de 2026",
      "comment": "O melhor hotel urbano do país. O restaurante dispensa apresentações e o bar de jazz ao vivo é um encanto."
    },
    {
      "userName": "Beatriz Nogueira",
      "userAvatar": "https://i.pravatar.cc/150?img=5",
      "rating": 5,
      "stayDate": "Agosto de 2026",
      "comment": "Atendimento impecável desde a recepção até o check-out. Quarto extremamente silencioso e acolhedor."
    }
  ],
  "Hotel Casa da Montanha Gramado": [
    {
      "userName": "Luciana Fontes",
      "userAvatar": "https://i.pravatar.cc/150?img=9",
      "rating": 5,
      "stayDate": "Julho de 2026",
      "comment": "O melhor café da manhã de hotel que já experimentei na vida! A piscina aquecida no frio de Gramado é perfeita."
    },
    {
      "userName": "Rodrigo Tavares",
      "userAvatar": "https://i.pravatar.cc/150?img=11",
      "rating": 5,
      "stayDate": "Junho de 2026",
      "comment": "Ficamos na suíte com hidro e foi maravilhoso. A localização permite fazer tudo a pé pelo centro."
    }
  ],
  "IL Campanario Villaggio Resort": [
    {
      "userName": "Camila Drummond",
      "userAvatar": "https://i.pravatar.cc/150?img=16",
      "rating": 5,
      "stayDate": "Fevereiro de 2026",
      "comment": "Excelente infraestrutura para famílias. Nossos filhos adoraram a recreação e a praia de Jurerê fica a 2 minutos."
    },
    {
      "userName": "Marcos Vinicius",
      "userAvatar": "https://i.pravatar.cc/150?img=14",
      "rating": 4,
      "stayDate": "Janeiro de 2026",
      "comment": "Ótimas piscinas e restaurante muito bom. Lugar seguro e muito agradável."
    }
  ],
  "Fera Palace Hotel Salvador": [
    {
      "userName": "Juliana Peixoto",
      "userAvatar": "https://i.pravatar.cc/150?img=20",
      "rating": 5,
      "stayDate": "Setembro de 2026",
      "comment": "O pôr do sol na piscina do rooftop com uma caipirinha de cacau foi o ponto alto da nossa viagem à Bahia!"
    },
    {
      "userName": "Gabriel Meireles",
      "userAvatar": "https://i.pravatar.cc/150?img=17",
      "rating": 5,
      "stayDate": "Agosto de 2026",
      "comment": "Quartos lindos com pé-direito altíssimo e restaurante maravilhoso. Vale cada centavo."
    }
  ],
  "Botanique Hotel Experience & Spa": [
    {
      "userName": "Renata Vasconcellos",
      "userAvatar": "https://i.pravatar.cc/150?img=25",
      "rating": 5,
      "stayDate": "Julho de 2026",
      "comment": "Paz absoluta. A conexão com a natureza, os tratamentos do spa e o menu degustação foram memoráveis."
    },
    {
      "userName": "Eduardo Prado",
      "userAvatar": "https://i.pravatar.cc/150?img=19",
      "rating": 5,
      "stayDate": "Maio de 2026",
      "comment": "Arquitetura impressionante. Tomar banho de ofurô olhando para a Mantiqueira é renovador."
    }
  ],
  "Pousada Maravilha dos Corais": [
    {
      "userName": "Fernanda Lins",
      "userAvatar": "https://i.pravatar.cc/150?img=32",
      "rating": 5,
      "stayDate": "Setembro de 2026",
      "comment": "O mar de Antunes é inacreditável, parece o Caribe! A equipe da pousada é atenciosa e a comida é deliciosa."
    },
    {
      "userName": "Lucas Mendonça",
      "userAvatar": "https://i.pravatar.cc/150?img=28",
      "rating": 5,
      "stayDate": "Agosto de 2026",
      "comment": "Acordar e pisar direto na areia quente é indescritível. O bangalô é super limpo e muito charmoso."
    }
  ],
  "Pousada Casas Brancas Boutique": [
    {
      "userName": "Patrícia Gusmão",
      "userAvatar": "https://i.pravatar.cc/150?img=29",
      "rating": 5,
      "stayDate": "Outubro de 2026",
      "comment": "O pôr do sol no lounge com música suave e drinques perfeitos é mágico. Um refúgio romântico sem igual."
    },
    {
      "userName": "Leonardo Ferraz",
      "userAvatar": "https://i.pravatar.cc/150?img=33",
      "rating": 5,
      "stayDate": "Setembro de 2026",
      "comment": "Café da manhã dos deuses servido em etapas. Localização perfeita para passear a pé por Búzios."
    }
  ],
  "Pousada do Ouro Centro Histórico": [
    {
      "userName": "Marcio Esteves",
      "userAvatar": "https://i.pravatar.cc/150?img=36",
      "rating": 5,
      "stayDate": "Agosto de 2026",
      "comment": "Parece que viajamos no tempo com todo o conforto de hoje. A tranquilidade do pátio interno é incrível."
    },
    {
      "userName": "Clara Sampaio",
      "userAvatar": "https://i.pravatar.cc/150?img=41",
      "rating": 4,
      "stayDate": "Julho de 2026",
      "comment": "Muito charmosa! Café da manhã com bolos caseiros quentinhos e atendimento super caloroso."
    }
  ],
  "Hotel das Cataratas A Belmond Hotel": [
    {
      "userName": "Vitor Hugo Rocha",
      "userAvatar": "https://i.pravatar.cc/150?img=52",
      "rating": 5,
      "stayDate": "Outubro de 2026",
      "comment": "Passear pelas passarelas das Cataratas completamente sozinho ao nascer do sol foi uma das melhores experiências da minha vida."
    },
    {
      "userName": "Simone Magalhães",
      "userAvatar": "https://i.pravatar.cc/150?img=47",
      "rating": 5,
      "stayDate": "Setembro de 2026",
      "comment": "Hotel impecável em tudo. A caipirinha à beira da piscina e o som das águas formam a combinação ideal."
    }
  ],
  "Pousada Morena Fernando de Noronha": [
    {
      "userName": "Daniela Rangel",
      "userAvatar": "https://i.pravatar.cc/150?img=49",
      "rating": 5,
      "stayDate": "Setembro de 2026",
      "comment": "A vista do Morro do Pico de dentro da piscina é surreal de tão linda. O chá da tarde depois da praia é um carinho enorme."
    },
    {
      "userName": "Bruno Castanho",
      "userAvatar": "https://i.pravatar.cc/150?img=53",
      "rating": 5,
      "stayDate": "Julho de 2026",
      "comment": "Melhor pousada de Noronha! Atendimento nota mil e comida maravilhosa."
    }
  ],
  "Essenza Hotel Jericoacoara": [
    {
      "userName": "Priscila Antunes",
      "userAvatar": "https://i.pravatar.cc/150?img=44",
      "rating": 5,
      "stayDate": "Outubro de 2026",
      "comment": "Nadar na piscina da varanda vendo os kitesurfers e o pôr do sol de Jericoacoara não tem preço!"
    },
    {
      "userName": "Gustavo Bicalho",
      "userAvatar": "https://i.pravatar.cc/150?img=59",
      "rating": 5,
      "stayDate": "Setembro de 2026",
      "comment": "Experiência ímpar em Jeri. O hotel é um espetáculo e os garçons são super atenciosos."
    }
  ],
  "Pousada Toca da Coruja Pipa": [
    {
      "userName": "Marcelo Diniz",
      "userAvatar": "https://i.pravatar.cc/150?img=60",
      "rating": 5,
      "stayDate": "Setembro de 2026",
      "comment": "Os macaquinhos vêm dar bom dia no café da manhã! O bangalô é enorme e o silêncio da mata à noite é reconfortante."
    },
    {
      "userName": "Larissa Rezende",
      "userAvatar": "https://i.pravatar.cc/150?img=45",
      "rating": 5,
      "stayDate": "Agosto de 2026",
      "comment": "Tudo impecável. O restaurante tem pratos incríveis e o translado para o beach club privativo é um diferencial."
    }
  ],
  "Pousada Inácia Chapada dos Veadeiros": [
    {
      "userName": "Helena Guimarães",
      "userAvatar": "https://i.pravatar.cc/150?img=48",
      "rating": 5,
      "stayDate": "Agosto de 2026",
      "comment": "Energia incrível! A piscina aquecida sob o céu estrelado do cerrado é algo que nunca vou esquecer."
    },
    {
      "userName": "André Pires",
      "userAvatar": "https://i.pravatar.cc/150?img=65",
      "rating": 5,
      "stayDate": "Julho de 2026",
      "comment": "Gastronomia primorosa e cachoeiras fáceis de visitar sem aglomeração. Recomendo de olhos fechados."
    }
  ],
  "Anavilhanas Jungle Lodge": [
    {
      "userName": "Claudia Brandão",
      "userAvatar": "https://i.pravatar.cc/150?img=38",
      "rating": 5,
      "stayDate": "Setembro de 2026",
      "comment": "Experiência transformadora na Amazônia com todo o conforto de um resort de luxo. Nadar com botos e ouvir a selva é sensacional."
    },
    {
      "userName": "Henrique Castilho",
      "userAvatar": "https://i.pravatar.cc/150?img=68",
      "rating": 5,
      "stayDate": "Agosto de 2026",
      "comment": "Passeios muito bem organizados e comida amazônica extraordinária, principalmente os peixes de rio."
    }
  ],
  "Pousada Solar da Ponte Tiradentes": [
    {
      "userName": "Bernardo Prado",
      "userAvatar": "https://i.pravatar.cc/150?img=69",
      "rating": 5,
      "stayDate": "Setembro de 2026",
      "comment": "O chá da tarde mineiro é uma experiência indescritível! Jardim lindo com esquilos e pássaros."
    },
    {
      "userName": "Tereza Cristina",
      "userAvatar": "https://i.pravatar.cc/150?img=43",
      "rating": 5,
      "stayDate": "Julho de 2026",
      "comment": "Quartos aconchegantes com cheiro de madeira limpa. Dá para fazer todos os passeios em Tiradentes a pé."
    }
  ],
  "Kenoa Exclusive Beach Spa & Resort": [
    {
      "userName": "Julio Cesar Brandão",
      "userAvatar": "https://i.pravatar.cc/150?img=70",
      "rating": 5,
      "stayDate": "Outubro de 2026",
      "comment": "O melhor hotel do Nordeste! Privacidade total na piscina da vila e gastronomia cinco estrelas."
    },
    {
      "userName": "Marcia Bottaro",
      "userAvatar": "https://i.pravatar.cc/150?img=40",
      "rating": 5,
      "stayDate": "Agosto de 2026",
      "comment": "O spa é relaxamento puro e a praia em frente é calma, perfeita para banho."
    }
  ],
  "Zagaia Eco Resort Bonito": [
    {
      "userName": "Thiago Paes",
      "userAvatar": "https://i.pravatar.cc/150?img=55",
      "rating": 5,
      "stayDate": "Setembro de 2026",
      "comment": "Excelente estrutura para descansar após os passeios de flutuação e rapel em Bonito. A equipe é muito prestativa."
    },
    {
      "userName": "Carolina Duarte",
      "userAvatar": "https://i.pravatar.cc/150?img=26",
      "rating": 4,
      "stayDate": "Agosto de 2026",
      "comment": "Muito verde, comida gostosa e as crianças se divertiram muito nas piscinas e com a recreação."
    }
  ],
  "Vila dos Orixás Boutique Hotel": [
    {
      "userName": "Natália Guitti",
      "userAvatar": "https://i.pravatar.cc/150?img=35",
      "rating": 5,
      "stayDate": "Outubro de 2026",
      "comment": "O paraíso existe! A Quarta Praia é calma e vazia. A piscina privativa no bangalô fez da nossa lua de mel algo inesquecível."
    },
    {
      "userName": "Fabio Leão",
      "userAvatar": "https://i.pravatar.cc/150?img=61",
      "rating": 5,
      "stayDate": "Setembro de 2026",
      "comment": "Comida fantástica e serviço com muito carinho. O transfer para a vila funciona perfeitamente."
    }
  ],
  "Itamambuca Eco Resort Ubatuba": [
    {
      "userName": "Gustavo Moretto",
      "userAvatar": "https://i.pravatar.cc/150?img=58",
      "rating": 5,
      "stayDate": "Setembro de 2026",
      "comment": "Adoramos atravessar o rio de caiaque para chegar na praia. Muita natureza, pássaros cantando e comida saborosa."
    },
    {
      "userName": "Sabrina Klein",
      "userAvatar": "https://i.pravatar.cc/150?img=30",
      "rating": 4,
      "stayDate": "Agosto de 2026",
      "comment": "Excelente refúgio para descansar de São Paulo. A estrutura é ótima e aceita cachorros com muito carinho."
    }
  ]
};

export async function seedReviews(
  hotelIdByName: Map<string, string>,
): Promise<number> {
  let totalReviews = 0;

  for (const [hotelName, reviews] of Object.entries(reviewsByHotel)) {
    const hotelId = hotelIdByName.get(hotelName);
    if (!hotelId || reviews.length === 0) continue;

    await prisma.review.createMany({
      data: reviews.map((rev) => ({
        hotelId,
        userName: rev.userName,
        userAvatar: rev.userAvatar,
        rating: rev.rating,
        stayDate: rev.stayDate,
        comment: rev.comment,
      })),
    });

    totalReviews += reviews.length;
  }

  return totalReviews;
}
