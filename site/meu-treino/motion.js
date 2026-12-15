/* Demos 3D. Vista transitória e independente dos dados salvos do diário. */
(function(){
'use strict';
const LR=window.LR=window.LR||{};
const library=[
 {"id": 1, "name": "Supino reto com halteres", "group": "Peito", "cues": ["Deite no banco, pés no chão e halteres ao lado do peito.", "Empurre os halteres para cima e desça com controle.", "Mantenha os punhos alinhados aos cotovelos na parte baixa."]},
 {"id": 2, "name": "Supino inclinado com halteres", "group": "Peito", "cues": ["Apoie as costas no banco inclinado e firme os pés no chão.", "Empurre os halteres acima do peito e retorne devagar.", "Evite levantar o quadril para ajudar na subida."]},
 {"id": 3, "name": "Crucifixo na máquina", "group": "Peito", "cues": ["Ajuste o banco para que as alças fiquem na altura do peito.", "Aproxime as mãos à frente e abra os braços devagar.", "Mantenha os cotovelos um pouco dobrados durante todo o arco."]},
 {"id": 4, "name": "Supino em máquina", "group": "Peito", "cues": ["Apoie as costas no encosto, com as alças na linha do peito.", "Empurre as alças à frente e volte sem soltar o peso.", "Mantenha os pés firmes e os punhos retos."]},
 {"id": 5, "name": "Crossover na polia", "group": "Peito", "cues": ["Dê um passo à frente entre as polias e abra os braços.", "Trace um arco com as mãos até uni-las à frente do peito.", "Mantenha o tronco estável e os cotovelos levemente dobrados."]},
 {"id": 6, "name": "Flexão de braços", "group": "Peito", "cues": ["Apoie as mãos no chão e alinhe a cabeça, o quadril e os pés.", "Dobre os cotovelos, desça o peito e empurre o chão para subir.", "Faça o peito e o quadril subirem juntos."]},
 {"id": 7, "name": "Puxada frontal na polia", "group": "Costas", "cues": ["Sente com as coxas sob o apoio e segure a barra acima da cabeça.", "Leve os cotovelos para baixo e puxe a barra à frente, até o alto do peito.", "Evite jogar o tronco para trás para mover a carga."]},
 {"id": 8, "name": "Remada articulada", "group": "Costas", "cues": ["Sente com o peito no apoio e os braços à frente.", "Leve os cotovelos para trás e retorne devagar.", "Mantenha o peito em contato com o apoio."]},
 {"id": 9, "name": "Remada baixa na polia", "group": "Costas", "cues": ["Apoie os pés na plataforma e deixe os joelhos levemente dobrados.", "Puxe a alça em direção ao abdômen e estenda os braços devagar.", "Evite balançar o tronco a cada repetição."]},
 {"id": 10, "name": "Remada unilateral com halter", "group": "Costas", "cues": ["Apoie uma mão e o joelho do mesmo lado no banco.", "Com o outro braço, puxe o halter até a lateral do tronco e desça.", "Mantenha o peito voltado para o chão, sem girar o tronco."]},
 {"id": 11, "name": "Pulldown com braços estendidos", "group": "Costas", "cues": ["Segure a barra da polia alta e incline o tronco um pouco à frente.", "Leve a barra em arco até as coxas e volte com controle.", "Mantenha os cotovelos quase estendidos, sem mudar o ângulo."]},
 {"id": 12, "name": "Desenvolvimento com halteres", "group": "Ombros", "cues": ["Em pé, aproxime os halteres dos ombros e firme o abdômen.", "Empurre os halteres para cima e volte até a altura dos ombros.", "Evite arquear a lombar para terminar a subida."]},
 {"id": 13, "name": "Elevação lateral com halteres", "group": "Ombros", "cues": ["Em pé, deixe os halteres ao lado das coxas e os cotovelos soltos.", "Abra os braços até a linha dos ombros e desça devagar.", "Evite usar impulso do tronco para levantar os pesos."]},
 {"id": 14, "name": "Crucifixo inverso na máquina", "group": "Ombros", "cues": ["Sente de frente para o encosto e segure as alças à frente.", "Abra os braços para os lados e retorne com controle.", "Mantenha o peito apoiado e os ombros longe das orelhas."]},
 {"id": 15, "name": "Elevação lateral na polia", "group": "Ombros", "cues": ["Fique de lado para a polia baixa e segure a alça com a mão mais distante.", "Eleve o braço para o lado até a linha do ombro e volte devagar.", "Deixe o cabo passar à frente, sem inclinar o tronco."]},
 {"id": 16, "name": "Desenvolvimento em máquina", "group": "Ombros", "cues": ["Ajuste o banco para começar com as alças próximas aos ombros.", "Empurre as alças para cima e retorne devagar.", "Mantenha as costas no encosto e os pés apoiados."]},
 {"id": 17, "name": "Agachamento livre (ou máquina guiada)", "group": "Quadríceps", "cues": ["Apoie a barra no alto das costas, abaixo do pescoço, e firme os pés.", "Dobre quadris e joelhos, depois empurre o chão para subir.", "Mantenha os joelhos na direção dos pés e os calcanhares no chão."]},
 {"id": 18, "name": "Leg press", "group": "Quadríceps", "cues": ["Apoie as costas e o quadril no banco, com os pés inteiros na plataforma.", "Flexione as pernas até onde o quadril se mantém apoiado e empurre de volta.", "Evite travar os joelhos no alto ou tirar os calcanhares da plataforma."]},
 {"id": 19, "name": "Cadeira extensora", "group": "Quadríceps", "cues": ["Alinhe os joelhos ao eixo da máquina e o rolo à frente das canelas.", "Estenda os joelhos para levantar o rolo e desça devagar.", "Mantenha o quadril no assento, sem chutar o rolo."]},
 {"id": 20, "name": "Afundo reverso com halteres", "group": "Quadríceps", "cues": ["Segure os halteres ao lado do corpo, com os pés na largura do quadril.", "Dê um passo para trás, dobre os joelhos e volte pelo pé da frente.", "Apoie o pé da frente inteiro no chão ao subir."]},
 {"id": 21, "name": "Agachamento goblet", "group": "Quadríceps", "cues": ["Segure um halter com as duas mãos junto ao peito.", "Agache entre as pernas e empurre o chão para subir.", "Mantenha a carga perto do peito e os calcanhares no chão."]},
 {"id": 22, "name": "Mesa flexora", "group": "Posteriores de coxa", "cues": ["Deite de bruços, alinhe os joelhos ao eixo e apoie o rolo acima dos calcanhares.", "Dobre os joelhos, aproxime os calcanhares dos glúteos e volte devagar.", "Mantenha o quadril apoiado durante o movimento."]},
 {"id": 23, "name": "Levantamento romeno com halteres", "group": "Posteriores de coxa", "cues": ["Fique em pé, halteres junto às coxas e joelhos um pouco dobrados.", "Leve o quadril para trás, desça os pesos perto das pernas e volte a ficar em pé.", "Pare a descida antes que as costas comecem a arredondar."]},
 {"id": 24, "name": "Cadeira flexora", "group": "Posteriores de coxa", "cues": ["Alinhe os joelhos ao eixo, com o rolo atrás das pernas, acima dos calcanhares.", "Puxe os calcanhares para baixo e para trás, depois volte devagar.", "Mantenha as coxas sob o apoio e as costas no encosto."]},
 {"id": 25, "name": "Stiff com halteres", "group": "Posteriores de coxa", "cues": ["Segure os halteres perto das coxas, com os joelhos quase estendidos.", "Leve o quadril para trás e incline o tronco. Volte estendendo o quadril.", "Mantenha a leve dobra dos joelhos e as costas alinhadas."]},
 {"id": 26, "name": "Elevação pélvica", "group": "Glúteos", "cues": ["Apoie o alto das costas no banco firme e firme os pés no chão.", "Eleve o quadril até alinhar ombros, quadris e joelhos. Desça devagar.", "Termine a subida com os glúteos, sem arquear a lombar."]},
 {"id": 27, "name": "Abdução de quadril na máquina", "group": "Glúteos", "cues": ["Sente com a parte externa das coxas em contato com os apoios.", "Afaste os joelhos e deixe as pernas voltarem devagar.", "Evite inclinar ou girar o tronco para ajudar a abrir as pernas."]},
 {"id": 28, "name": "Coice na polia", "group": "Glúteos", "cues": ["Prenda a tornozeleira à polia baixa e segure o apoio à frente.", "Leve a perna para trás e retorne sem soltar a tensão do cabo.", "Pare antes que o quadril gire ou a lombar arqueie."]},
 {"id": 29, "name": "Rosca direta na barra W", "group": "Bíceps", "cues": ["Segure as curvas da barra W com as palmas voltadas para cima e para dentro.", "Dobre os cotovelos, eleve a barra e desça sem deixar o peso cair.", "Evite levar os cotovelos para a frente ou embalar o corpo."]},
 {"id": 30, "name": "Rosca alternada com halteres", "group": "Bíceps", "cues": ["Fique em pé, com um halter em cada mão e os braços junto ao corpo.", "Suba um halter, vire a palma para cima e desça. Alterne os braços.", "Mantenha os cotovelos perto das costelas e o tronco parado."]},
 {"id": 31, "name": "Rosca martelo com halteres", "group": "Bíceps", "cues": ["Segure os halteres com as palmas voltadas uma para a outra.", "Dobre os dois cotovelos, eleve os pesos e retorne devagar.", "Mantenha os polegares para cima e os punhos retos."]},
 {"id": 32, "name": "Rosca na polia", "group": "Bíceps", "cues": ["De frente para a polia baixa, segure a barra com as palmas para cima.", "Dobre os cotovelos para subir a barra e retorne com controle.", "Mantenha os braços junto ao tronco, sem se inclinar para trás."]},
 {"id": 33, "name": "Tríceps na corda", "group": "Tríceps", "cues": ["Segure as pontas da corda na polia alta, com os cotovelos junto ao corpo.", "Estenda os cotovelos, afaste um pouco as pontas e retorne devagar.", "Evite mover os cotovelos para trás ao empurrar a corda."]},
 {"id": 34, "name": "Tríceps acima da cabeça na polia", "group": "Tríceps", "cues": ["De costas para a polia baixa, segure a corda atrás da cabeça.", "Estenda os cotovelos para elevar as mãos e retorne devagar.", "Mantenha os braços perto da cabeça e o abdômen firme."]},
 {"id": 35, "name": "Tríceps na barra V", "group": "Tríceps", "cues": ["De frente para a polia alta, segure as duas pontas da barra V.", "Empurre a barra para baixo estendendo os cotovelos e volte devagar.", "Mantenha os cotovelos ao lado do tronco e os punhos alinhados."]},
 {"id": 36, "name": "Extensão de tríceps com halter", "group": "Tríceps", "cues": ["Segure um halter com as duas mãos atrás da cabeça e os cotovelos para cima.", "Estenda os cotovelos e baixe o halter lentamente atrás da cabeça.", "Mantenha o tronco firme e evite abrir demais os cotovelos."]},
 {"id": 37, "name": "Panturrilha em pé na máquina", "group": "Panturrilhas", "cues": ["Ajuste as almofadas sobre os ombros e apoie a frente dos pés na plataforma.", "Eleve os calcanhares e desça devagar, sem quicar.", "Mantenha o peso distribuído na frente dos dois pés."]},
 {"id": 38, "name": "Panturrilha sentada", "group": "Panturrilhas", "cues": ["Sente com as coxas sob os apoios e a frente dos pés na base.", "Suba os calcanhares, faça uma breve pausa e desça com controle.", "Mova os tornozelos sem usar o tronco para impulsionar a carga."]},
 {"id": 39, "name": "Panturrilha unilateral em pé", "group": "Panturrilhas", "cues": ["Segure um apoio firme e tire um pé do chão.", "Eleve e abaixe o calcanhar da perna de apoio. Depois troque de lado.", "Use a mão para se equilibrar, sem puxar o corpo para cima."]},
 {"id": 40, "name": "Prancha frontal", "group": "Abdômen", "cues": ["Apoie as pontas dos pés e os antebraços, com os cotovelos sob os ombros.", "Sustente o corpo em linha reta, com o abdômen firme e a respiração livre.", "Evite deixar o quadril cair ou subir durante a prancha."]},
 {"id": 41, "name": "Crunch no solo", "group": "Abdômen", "cues": ["Deite de costas, dobre os joelhos e estenda as mãos em direção às coxas.", "Aproxime as costelas do quadril, tire os ombros do chão e volte devagar.", "Deixe a lombar apoiada e o pescoço relaxado."]},
 {"id": 42, "name": "Abdominal na polia", "group": "Abdômen", "cues": ["Ajoelhe de frente para a polia alta e segure a corda ao lado das têmporas.", "Encurve o tronco aproximando as costelas do quadril e volte devagar.", "Mantenha o quadril estável, sem puxar a corda com os braços."]},
 {"id": 43, "name": "Dead bug", "group": "Abdômen", "cues": ["Deite de costas, braços para cima e joelhos dobrados sobre o quadril.", "Estenda um braço e a perna oposta, volte ao centro e alterne os lados.", "Encurte o movimento se a lombar começar a se afastar do chão."]},
 {"id": 44, "name": "Supino com halteres no chão", "group": "Peito", "cues": ["Deite no chão com os halteres junto ao peito e os joelhos dobrados.", "Empurre os pesos para cima. Desça até os braços tocarem o chão de leve.", "Mantenha os punhos sobre os cotovelos, sem bater os braços no chão."]},
 {"id": 45, "name": "Supino neutro com halteres no chão", "group": "Peito", "cues": ["Deite no chão com um halter em cada mão, palmas voltadas uma para a outra.", "Empurre os pesos acima do peito e desça até os braços tocarem o chão.", "Mantenha as palmas frente a frente durante toda a repetição."]},
 {"id": 46, "name": "Crucifixo parcial no chão (amplitude confortável)", "group": "Peito", "cues": ["Deite de costas e abra os braços com os cotovelos levemente dobrados.", "Aproxime os halteres em arco acima do peito e reabra até onde for confortável.", "Mantenha a dobra dos cotovelos e evite bater os braços no chão."]},
 {"id": 47, "name": "Remada curvada com halteres", "group": "Costas", "cues": ["Incline o tronco a partir do quadril e deixe os halteres abaixo dos ombros.", "Puxe os pesos para as laterais do tronco e estenda os braços devagar.", "Mantenha o mesmo ângulo do tronco ao subir e descer."]},
 {"id": 48, "name": "Remada apoiada no joelho com halter", "group": "Costas", "cues": ["Incline o tronco e apoie a mão livre na coxa da frente, perto do joelho.", "Puxe o halter em direção ao quadril e desça devagar. Troque de lado.", "Evite girar os ombros ao levantar o halter."]},
 {"id": 49, "name": "Pullover com halter", "group": "Costas", "cues": ["Deite de costas no chão e segure um halter com as duas mãos acima do peito.", "Leve o peso em arco para trás da cabeça e retorne sobre o peito.", "Limite o arco ao ponto em que consegue manter a lombar estável."]},
 {"id": 50, "name": "Crucifixo inverso com halteres", "group": "Ombros", "cues": ["Incline o tronco a partir do quadril, com os pesos abaixo dos ombros.", "Abra os braços para os lados e retorne com controle.", "Mantenha uma leve dobra nos cotovelos, sem puxá-los para a cintura."]},
 {"id": 51, "name": "Elevação lateral unilateral", "group": "Ombros", "cues": ["Em pé, segure um halter ao lado da coxa e mantenha os pés firmes.", "Eleve o braço para o lado até a linha do ombro e desça. Alterne os lados.", "Evite inclinar o corpo ou encolher o ombro para levantar o peso."]},
 {"id": 52, "name": "Afundo com halteres", "group": "Quadríceps", "cues": ["Segure os halteres ao lado do corpo, com os pés na largura do quadril.", "Dê um passo à frente, dobre os joelhos e empurre o chão para voltar.", "Mantenha o joelho da frente na direção do pé."]},
 {"id": 53, "name": "Agachamento com halteres", "group": "Quadríceps", "cues": ["Fique em pé, com um halter ao lado de cada coxa.", "Dobre os joelhos e o quadril para agachar, depois empurre o chão e suba.", "Distribua o peso pelo pé inteiro e mantenha os halteres perto do corpo."]},
 {"id": 54, "name": "Agachamento búlgaro adaptado", "group": "Quadríceps", "cues": ["Apoie o pé de trás em uma base baixa e firme, com o pé da frente no chão.", "Dobre a perna da frente e desça o joelho de trás. Suba pelo pé da frente.", "Mantenha distância lateral entre os pés para facilitar o equilíbrio."]},
 {"id": 55, "name": "Stiff unilateral com halter", "group": "Posteriores de coxa", "cues": ["Segure o halter na mão oposta à perna de apoio, com o joelho destravado.", "Incline o tronco e leve a perna livre para trás. Volte estendendo o quadril.", "Mantenha os dois lados do quadril voltados para o chão."]},
 {"id": 56, "name": "Ponte de glúteos com calcanhares afastados", "group": "Posteriores de coxa", "cues": ["Deite de costas com os calcanhares no chão, mais longe dos glúteos.", "Pressione os calcanhares no chão, eleve o quadril e desça devagar.", "Mantenha os joelhos levemente dobrados e evite arquear a lombar."]},
 {"id": 57, "name": "Elevação pélvica com halter", "group": "Glúteos", "cues": ["Apoie o alto das costas no banco e segure o halter sobre a dobra do quadril.", "Empurre o chão com os pés e suba o quadril até alinhar o tronco às coxas.", "Segure a carga com as duas mãos para que ela não role."]},
 {"id": 58, "name": "Ponte de glúteos com halter", "group": "Glúteos", "cues": ["Deite no chão, dobre os joelhos e segure o halter sobre a dobra do quadril.", "Eleve o quadril, contraia os glúteos e volte ao chão com controle.", "Mantenha os ombros no chão e o halter firme com as duas mãos."]},
 {"id": 59, "name": "Rosca concentrada com halter", "group": "Bíceps", "cues": ["Sente com as pernas afastadas e apoie o braço na parte interna da coxa.", "Dobre o cotovelo e leve o halter em direção ao ombro. Desça devagar.", "Evite mover o tronco para alcançar o peso."]},
 {"id": 60, "name": "Tríceps testa com halteres", "group": "Tríceps", "cues": ["Deite no banco e segure os halteres com os cotovelos apontados para cima.", "Estenda os cotovelos e volte devagar com os pesos ao lado da testa.", "Mantenha os braços estáveis e os pesos afastados do rosto."]},
 {"id": 61, "name": "Tríceps acima da cabeça unilateral", "group": "Tríceps", "cues": ["Em pé, dobre um cotovelo acima da cabeça, com o halter atrás dela.", "Estenda o cotovelo, desça devagar e depois troque de braço.", "Evite inclinar o tronco para o lado durante a extensão."]},
 {"id": 62, "name": "Elevação de panturrilhas com halteres", "group": "Panturrilhas", "cues": ["Segure os halteres ao lado das coxas e mantenha os pés paralelos.", "Suba na ponta dos pés e abaixe os calcanhares devagar.", "Mantenha o corpo ereto e evite dobrar os joelhos para ganhar impulso."]},
 {"id": 63, "name": "Abdominal reverso", "group": "Abdômen", "cues": ["Deite de costas com os braços no chão e os joelhos dobrados sobre o quadril.", "Enrole a pelve e tire o quadril um pouco do chão. Volte com controle.", "Evite balançar as pernas para iniciar a subida."]},
 {"id": 64, "name": "Flexão de braços (adapte a inclinação)", "group": "Peito", "cues": ["Apoie as mãos em um banco firme e mantenha o corpo alinhado até os pés.", "Leve o peito em direção ao banco e empurre o apoio para subir.", "Escolha uma altura em que consiga mover peito e quadril juntos."]},
 {"id": 65, "name": "Flexão de braços com mãos afastadas", "group": "Peito", "cues": ["Apoie as mãos um pouco além da largura dos ombros e firme o abdômen.", "Dobre os cotovelos, desça o peito e empurre o chão para voltar.", "Evite afastar tanto as mãos que os ombros fiquem desconfortáveis."]},
 {"id": 66, "name": "Flexão com pés elevados (se confortável)", "group": "Peito", "cues": ["Apoie os pés em um banco baixo e firme e as mãos no chão.", "Desça o peito em direção ao chão e empurre de volta.", "Mantenha o abdômen firme para evitar que o quadril afunde."]},
 {"id": 67, "name": "Flexão com pausa na descida", "group": "Peito", "cues": ["Apoie as mãos no chão e mantenha o corpo alinhado dos ombros aos pés.", "Desça com controle, faça uma pausa perto do chão e empurre para cima.", "Sustente a pausa sem descansar o peito no chão."]},
 {"id": 68, "name": "Puxada isométrica com toalha (oposição das mãos)", "group": "Costas", "cues": ["Segure as pontas da toalha na altura do peito, com os cotovelos dobrados.", "Puxe as pontas em direções opostas e sustente a tensão sem mover os braços.", "Mantenha os ombros longe das orelhas e respire normalmente."]},
 {"id": 69, "name": "Extensão de tronco no solo", "group": "Costas", "cues": ["Deite de bruços, braços ao lado das coxas e olhar para o chão.", "Eleve o peito um pouco e volte devagar, mantendo as pernas no chão.", "Alongue a nuca, sem jogar a cabeça para trás."]},
 {"id": 70, "name": "Remada isométrica contra ponto fixo seguro", "group": "Costas", "cues": ["Segure as alças de uma estrutura firme, própria para sustentar seu peso.", "Puxe o peito em direção às alças e sustente com os cotovelos dobrados.", "Confira a fixação antes de se inclinar e mantenha o corpo alinhado."]},
 {"id": 71, "name": "Flexão pike adaptada", "group": "Ombros", "cues": ["Apoie mãos e pés no chão e eleve o quadril em forma de V invertido.", "Dobre os cotovelos, aproxime a cabeça do chão e empurre para subir.", "Mantenha o quadril alto e evite apoiar a cabeça no chão."]},
 {"id": 72, "name": "Elevação em Y deitado de bruços", "group": "Ombros", "cues": ["Deite de bruços com os braços nas diagonais à frente, formando um Y.", "Erga os braços alguns centímetros e retorne devagar.", "Olhe para o chão e mantenha o peito apoiado."]},
 {"id": 73, "name": "Elevação em T deitado de bruços", "group": "Ombros", "cues": ["Deite de bruços com os braços abertos na linha dos ombros, formando um T.", "Aproxime as escápulas, erga os braços um pouco e retorne devagar.", "Evite levantar a cabeça ou encolher os ombros."]},
 {"id": 74, "name": "Agachamento livre", "group": "Quadríceps", "cues": ["Fique em pé, com os pés afastados em uma posição confortável.", "Dobre quadris e joelhos para descer. Empurre o chão para subir.", "Mantenha os calcanhares apoiados e os joelhos na direção dos pés."]},
 {"id": 75, "name": "Afundo reverso sem carga", "group": "Quadríceps", "cues": ["Fique em pé com os pés na largura do quadril.", "Dê um passo para trás, dobre os joelhos e volte pelo pé da frente.", "Mantenha o pé da frente inteiro no chão e o tronco firme."]},
 {"id": 76, "name": "Agachamento com pausa", "group": "Quadríceps", "cues": ["Posicione os pés em uma base confortável e firme o abdômen.", "Agache, faça uma pausa na parte baixa e suba sem impulso.", "Sustente a pausa com os calcanhares no chão e os joelhos alinhados aos pés."]},
 {"id": 77, "name": "Agachamento búlgaro apoiado", "group": "Quadríceps", "cues": ["Apoie o pé de trás em uma base firme e segure um suporte fixo com a mão.", "Desça o joelho de trás e empurre o chão com a perna da frente para subir.", "Use a mão para se equilibrar, sem puxar o corpo."]},
 {"id": 78, "name": "Ponte de glúteos com pés afastados", "group": "Posteriores de coxa", "cues": ["Deite de costas, dobre os joelhos e afaste os pés além da largura do quadril.", "Pressione o chão com os pés, eleve o quadril e desça devagar.", "Mantenha os joelhos na direção dos pés durante o movimento."]},
 {"id": 79, "name": "Flexão de joelhos deslizante (piso seguro)", "group": "Posteriores de coxa", "cues": ["Deite de costas e apoie os calcanhares em discos deslizantes, em piso livre.", "Eleve o quadril, deslize os calcanhares para perto dos glúteos e volte devagar.", "Controle a volta para evitar que os pés escapem."]},
 {"id": 80, "name": "Ponte unilateral com apoio", "group": "Posteriores de coxa", "cues": ["Deite de costas, apoie um pé no chão e deixe a outra perna elevada.", "Pressione o pé de apoio, eleve o quadril e desça. Depois troque de lado.", "Mantenha os dois lados do quadril na mesma altura."]},
 {"id": 81, "name": "Ponte de glúteos", "group": "Glúteos", "cues": ["Deite de costas com os joelhos dobrados e os pés apoiados no chão.", "Eleve o quadril até alinhar os ombros, o quadril e os joelhos. Desça devagar.", "Contraia os glúteos sem exagerar na curva da lombar."]},
 {"id": 82, "name": "Elevação pélvica unilateral", "group": "Glúteos", "cues": ["Apoie o alto das costas em um banco firme e mantenha só um pé no chão.", "Eleve o quadril com a perna de apoio. Desça com controle e troque de lado.", "Evite que o quadril gire ou caia para o lado da perna suspensa."]},
 {"id": 83, "name": "Isometria de flexão de cotovelo com oposição manual", "group": "Bíceps", "cues": ["Dobre o cotovelo em ângulo reto e coloque a outra mão sobre o punho.", "Tente dobrar o braço enquanto a mão oposta impede o movimento.", "Mantenha o cotovelo junto ao corpo e respire durante a contração."]},
 {"id": 84, "name": "Flexão de cotovelo autorresistida (mão oposta)", "group": "Bíceps", "cues": ["Deixe o cotovelo ao lado do corpo e coloque a outra mão sobre o punho.", "Dobre o cotovelo contra a pressão da outra mão e volte com controle.", "Ajuste a pressão para que o braço se mova sem trancos."]},
 {"id": 85, "name": "Flexão fechada com joelhos apoiados", "group": "Tríceps", "cues": ["Apoie os joelhos no chão e aproxime as mãos sob o peito.", "Desça o peito com os cotovelos junto ao corpo e empurre o chão para subir.", "Mantenha ombros, quadril e joelhos alinhados."]},
 {"id": 86, "name": "Extensão de cotovelo com oposição manual", "group": "Tríceps", "cues": ["Dobre o cotovelo ao lado do corpo e coloque a outra mão sob o punho.", "Estenda o cotovelo contra a pressão da outra mão e retorne devagar.", "Use uma pressão que permita mover o antebraço sem mexer o ombro."]},
 {"id": 87, "name": "Panturrilha bilateral com pausa", "group": "Panturrilhas", "cues": ["Fique em pé, com os pés paralelos e o peso dividido entre eles.", "Eleve os calcanhares, faça uma pausa no alto e desça devagar.", "Mantenha os tornozelos alinhados, sem virar os pés para fora."]}
];
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const icon=(n,size=20)=>LR.icon(n,size);
const btn=(item,cls='')=>`<button type="button" data-motion-open="${item.id}" class="mg-link ${cls}" aria-haspopup="dialog" aria-label="Ver execução 3D de ${LR.esc(item.name)}">${icon('play',16)} Ver execução 3D</button>`;
LR.motionLink=(name,cls)=>{
 // Compatibilidade com as fichas salvas antes da correção do nome do exercício 84.
 const canonical=typeof name==='string'?name.replace('autorrresistida','autorresistida'):name;
 const item=library.find(e=>e.name===canonical);
 return item?btn(item,cls):'';
};
LR.movimentosView=()=>`<section class="mg-list"><button type="button" data-page="home" class="mg-back">${icon('chevron-left',17)} Hoje</button>
 <h1>Guia de movimentos</h1>
 <p>Veja a execução em 3D, gire o modelo e ajuste a velocidade.</p>
 <div class="mg-find">${icon('search')}<input id="mg-query" type="search" autocomplete="off" placeholder="Ex. supino, costas ou halter" aria-label="Buscar exercício ou grupo muscular"></div>
 <div class="mg-filters"><select id="mg-group" aria-label="Filtrar por grupo muscular"><option value="">Todos os grupos</option>${[...new Set(library.map(e=>e.group))].sort((a,b)=>a.localeCompare(b,'pt-BR')).map(g=>`<option>${LR.esc(g)}</option>`).join('')}</select>
 <button type="button" id="mg-clear" disabled>Limpar</button></div>
 <p role="status" id="mg-count"></p><div id="mg-results"></div></section>`;
LR.movimentosBind=()=>{
 const field=document.getElementById('mg-query'),list=document.getElementById('mg-results');
 const group=document.getElementById('mg-group'),reset=document.getElementById('mg-clear');
 function search(){
   const terms=clean(field.value).split(/\s+/);
   reset.disabled=!field.value&&!group.value;
   const found=library.filter(item=>(!group.value||item.group===group.value)&&terms.every(w=>clean(item.group+' '+item.name).includes(w)));
   document.getElementById('mg-count').textContent=found.length===0?'Nada encontrado. Limpe os filtros ou procure pelo nome do exercício.':found.length+(found.length===1?' exercício':' exercícios');
   list.innerHTML=found.map(item=>`<button type="button" class="action-row" data-motion-open="${item.id}" aria-haspopup="dialog"><span class="badge">${icon('play',18)}</span><span><strong>${LR.esc(item.name)}</strong><small>${item.group}</small></span></button>`).join('');
 }
 group.addEventListener('change',search);
 reset.onclick=()=>{field.value='';group.value='';search();field.focus()};
 field.addEventListener('input',search);search();
};
const guide=document.createElement('dialog');
guide.id='motion-guide';guide.setAttribute('aria-labelledby','mg-heading');document.body.append(guide);
const $=selector=>guide.querySelector(selector);
let cleanUp;
function close(){
 if(guide.open)guide.close();
 if(cleanUp){cleanUp();cleanUp=null}
}
guide.addEventListener('close',()=>{if(!guide.open)close()});
LR.closeMotion=close;
LR.openMotion=function(id){
 const item=library.find(row=>row.id===id);
 if(!item||guide.open)return;
 const hold=[40,68,70,83].includes(id);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const rest=document.querySelector('#ts-session [data-rest]');
 const showTimer=rest&&LR.state?.active?.timer;
 const labels=['Posição inicial',hold?'Sustentação':'Movimento','Atenção'];
 const reading=/^Agachamento/.test(item.name)?['/enciclopedia/cadernos/alavancas-no-agachamento/','Como funcionam as alavancas no agachamento']
   :item.group==='Quadríceps'?['/enciclopedia/cadernos/hipertrofia-regional/','O quadríceps cresce por igual?']
   :hold?['/conteudos/diario-de-treino-como-registrar/','Como registrar o treino']
   :['/conteudos/descanso-entre-series-hipertrofia/','Descanso entre séries'];
 guide.innerHTML=`<div class="mg-top"><div><p class="mg-kicker">${item.group} · ${hold?'Isometria':'Execução'} 3D</p>
 <h2 id="mg-heading">${LR.esc(item.name)}</h2></div>
 <button type="button" aria-label="Fechar demonstração" data-motion-close autofocus>${icon('x',22)}</button></div>
 <div class="mg-figure">
 <canvas role="img" aria-label="Modelo 3D de ${LR.esc(item.name)}" aria-describedby="mg-steps"></canvas>
 <div class="mg-info"><span data-phase></span><span>${showTimer?'<span data-motion-rest role="timer"></span>':'Arraste para girar'}</span></div>
 <div class="mg-controls">
 <input data-motion-scrub aria-label="Posição na demonstração" type="range" min="0" max="1000" step="1" value="0">
 <div class="mg-buttons"><button type="button" data-motion-play></button>
 <button type="button" data-motion-angle aria-label="Mudar ângulo da câmera">${icon('orbit',19)} Ângulo</button>
 <label class="mg-rate"><select data-motion-rate aria-label="Velocidade da demonstração"><option value="0.5">0,5×</option><option value="0.75">0,75×</option><option value="1" selected>1×</option></select>${icon('down',15)}</label>
 </div></div></div>
 <ol id="mg-steps">${item.cues.map((text,i)=>`<li><span>${i===2?icon('alert',18):'0'+(i+1)}</span><div><strong>${labels[i]}</strong><p>${LR.esc(text)}</p></div></li>`).join('')}</ol>
 <p class="mg-foot">O modelo é ilustrativo. Ajuste a execução com um profissional de educação física.${navigator.onLine && !rest?'<br><a class="mg-link" target="_blank" rel="noopener noreferrer" href="'+reading[0]+'" aria-label="'+reading[1]+' (abre em outra aba)">'+reading[1]+' '+icon('arrow-right',16)+'</a>':''}</p>`;
 guide.showModal();guide.scrollTop=0;
 const canvas=$('canvas'),play=$('[data-motion-play]'),rate=$('select'),slider=$('input'),phase=$('[data-phase]'),clock=$('[data-motion-rest]');
 const dismiss=$('[data-motion-close]');
 dismiss.onclick=close;
 // Depois de girar o modelo, alguns navegadores entregam o toque sem gerar click.
 // Deixe o click nativo prevalecer. Ignore rolagem, gesto cancelado e diálogos já trocados.
 let touch=null;
 dismiss.onpointerdown=e=>{
   touch=e.isPrimary&&e.pointerType==='touch'?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;
 };
 dismiss.onpointercancel=()=>{touch=null};
 dismiss.onpointerup=e=>{
   const start=touch;touch=null;
   if(!start||e.pointerId!==start.id||Math.hypot(e.clientX-start.x,e.clientY-start.y)>8)return;
   const r=dismiss.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
   setTimeout(()=>{if(guide.open&&dismiss.isConnected)close()},180);
 };
 let scene;
 try{scene=LR.scene(canvas,id)}catch{scene=null}
 if(!scene){
   $('.mg-figure').innerHTML='<p class="mg-foot">Seu dispositivo não conseguiu abrir a animação. Confira as orientações abaixo.</p>';
   return;
 }
 const views=[[scene.yaw,scene.pitch],[90,9],[0,11],[157,32],[75,76]];
 let view=0,yaw=scene.yaw,drag=null,frame=0,then=0,time=0,alt=false,playing=!reduced.matches;
 const duration=hold?5200:[76,87].includes(id)?5100:4100;
 function draw(){
   const q=time/duration,ratio=Math.min(q,1-q)*2,slowed=[76,87].includes(id)?Math.min(1,ratio*1.27):ratio;
   scene.draw(.5-.5*Math.cos(Math.PI*slowed),alt);
   const label=hold?'Sustente a posição':ratio<.1?'Posição inicial':slowed>.996&&[67,76,87].includes(id)?'Pausa':q<.5?'Movimento':'Retorno';
   if(phase.textContent!==label)phase.textContent=label;
   const n=Math.round(1000*q);
   slider.value=String(n);
   slider.setAttribute('aria-valuetext',label+' · '+Math.round(n/10)+'%');
 }
 function updateClock(){
   if(!clock)return;
   const label=document.querySelector('#ts-session [data-rest-label]')?.textContent;
   clock.textContent=label==='Tempo esgotado'?'Descanso encerrado':label+' '+rest.textContent;
 }
 const ticker=clock?setInterval(updateClock,400):null;
 updateClock();
 function animate(now){
   if(!guide.open||!playing||document.hidden)return;
   if(!then)then=now;
   if(now-then>=32){
     time+=Math.min(120,now-then)*Number(rate.value);then=now;
     if(time>=duration){time%=duration;alt=!alt}
     draw();
   }
   frame=requestAnimationFrame(animate);
 }
 function sync(){
   cancelAnimationFrame(frame);then=0;
   play.setAttribute('aria-pressed',String(playing));
   play.setAttribute('aria-label',playing?'Pausar demonstração':'Reproduzir demonstração');
   play.innerHTML=icon(playing?'pause':'play',21);
   if(playing&&!document.hidden)frame=requestAnimationFrame(animate);
 }
 function setAngle(y,p){yaw=y;scene.orient(y,p);draw()}
 play.onclick=()=>{playing=!playing;sync()};
 slider.oninput=()=>{playing=false;time=duration*Number(slider.value)/1000;sync();draw()};
 $('[data-motion-angle]').onclick=()=>{view=(view+1)%views.length;setAngle(...views[view])};
 canvas.onpointerdown=e=>{if(e.isPrimary){drag={x:e.clientX,yaw};canvas.setPointerCapture(e.pointerId)}};
 canvas.onpointermove=e=>{if(drag&&e.isPrimary)setAngle(drag.yaw+(e.clientX-drag.x)*.68,views[view][1])};
 canvas.onlostpointercapture=()=>{drag=null};
 const resize=()=>{if(guide.open){scene.fit();draw()}};
 const preference=()=>{if(reduced.matches){playing=false;sync()}};
 const observer=new ResizeObserver(resize);observer.observe(canvas);
 document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',preference);
 cleanUp=()=>{
   observer.disconnect();cancelAnimationFrame(frame);clearInterval(ticker);
   document.removeEventListener('visibilitychange',sync);reduced.removeEventListener('change',preference);
   guide.replaceChildren();
 };
 draw();sync();
};
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-motion-open]');
 if(b)LR.openMotion(Number(b.dataset.motionOpen));
});
})();
