// The first option of each question is the correct one; options are shuffled at runtime.
const RAW = [
  ["racismo", "¿Qué es el racismo?", ["Discriminación por origen étnico o color de piel", "Preferir cierto tipo de comida", "Discriminación por la edad", "Una opinión política cualquiera"], "El racismo trata de forma desigual a las personas por su origen étnico o su color de piel."],
  ["racismo", "Rechazan a un candidato bien calificado por su color de piel. ¿Qué tipo de discriminación es?", ["Racismo", "Edadismo", "Capacitismo", "Clasismo"], "Negar oportunidades por el color de piel es racismo, aunque la persona esté calificada."],
  ["racismo", "¿Qué es un estereotipo racial?", ["Una idea simplificada y generalizada sobre un grupo étnico", "Un dato científico comprobado", "Una tradición cultural", "Un tipo de censo"], "Los estereotipos reducen a las personas a una idea falsa sobre su grupo."],
  ["racismo", "Un guardia vigila solo a clientes de cierto origen étnico. Esto se conoce como:", ["Perfilamiento racial", "Protocolo normal de seguridad", "Inclusión", "Trato preferente"], "El perfilamiento racial sospecha de personas solo por su origen étnico."],
  ["sexismo", "Pagarle menos a una mujer que a un hombre por el mismo trabajo es:", ["Brecha salarial de género", "Una práctica justa", "Edadismo", "Meritocracia"], "A igual trabajo corresponde igual salario, sin importar el género."],
  ["sexismo", "La frase \"el fútbol no es cosa de niñas\" refleja:", ["Un estereotipo de género", "Un hecho biológico", "Una norma legal", "Una muestra de respeto"], "Asignar actividades según el género limita la libertad de las personas."],
  ["sexismo", "¿Qué es el \"techo de cristal\"?", ["Barreras invisibles que impiden a las mujeres llegar a puestos altos", "Un estilo de arquitectura", "Una ley laboral", "Un beneficio de oficina"], "El techo de cristal son obstáculos no escritos que frenan el ascenso de las mujeres."],
  ["sexismo", "¿Qué promueve la igualdad de género?", ["Los mismos derechos y oportunidades para todos los géneros", "Que un género domine al otro", "Separar las tareas por sexo", "Ignorar las diferencias salariales"], "La igualdad de género busca que nadie tenga menos oportunidades por su género."],
  ["edadismo", "No contratar a alguien de 55 años porque \"ya no aprende\" es:", ["Edadismo", "Una decisión objetiva", "Xenofobia", "Sexismo"], "El edadismo juzga las capacidades de alguien solo por su edad."],
  ["edadismo", "El edadismo puede afectar a:", ["Personas de cualquier edad, jóvenes o mayores", "Solo a personas ancianas", "Solo a niños", "A nadie"], "Ignorar a jóvenes o descartar a mayores por su edad son formas de edadismo."],
  ["edadismo", "Ignorar la opinión de un joven solo por su edad es:", ["Discriminación por edad", "Madurez", "Respeto a la jerarquía", "Capacitismo"], "Las ideas valen por su contenido, no por la edad de quien las dice."],
  ["edadismo", "¿Cuál es una actitud contra el edadismo?", ["Valorar los aportes de todas las edades", "Hacer bromas sobre la vejez", "Excluir a los mayores de la tecnología", "Suponer que los jóvenes son irresponsables"], "Valorar a cada persona sin prejuicios de edad construye igualdad."],
  ["capacitismo", "¿Qué es el capacitismo?", ["Discriminación hacia personas con discapacidad", "Tener muchas capacidades", "Un programa de capacitación", "Discriminación por la religión"], "El capacitismo trata como inferiores a las personas con discapacidad."],
  ["capacitismo", "Un edificio público sin rampas ni ascensor es un ejemplo de:", ["Barrera de accesibilidad", "Diseño moderno", "Ahorro justificado", "Medida de seguridad"], "La falta de accesibilidad excluye a las personas con movilidad reducida."],
  ["capacitismo", "¿Cuál es la forma respetuosa de referirse?", ["Persona con discapacidad", "Minusválido", "Inválido", "Incapacitado"], "Decir \"persona con discapacidad\" pone primero a la persona."],
  ["capacitismo", "Hablarle solo al acompañante de alguien en silla de ruedas, ignorándolo, es:", ["Capacitismo", "Cortesía", "Eficiencia", "Xenofobia"], "Las personas con discapacidad pueden hablar por sí mismas y merecen trato directo."],
  ["xenofobia", "¿Qué es la xenofobia?", ["Rechazo u odio hacia personas extranjeras", "Miedo a los espacios cerrados", "Amor por viajar", "Discriminación por la edad"], "La xenofobia rechaza a las personas por venir de otro país."],
  ["xenofobia", "Burlarse del acento de un compañero migrante es:", ["Xenofobia", "Humor inocente", "Edadismo", "Una corrección educativa"], "Burlarse del origen de alguien lo excluye y lo humilla."],
  ["xenofobia", "Negarle el alquiler de una vivienda a alguien por ser de otro país es:", ["Discriminación xenófoba", "Una decisión económica neutral", "Capacitismo", "Un derecho sin límites"], "Negar vivienda por la nacionalidad es discriminación."],
  ["xenofobia", "¿Qué ayuda a combatir la xenofobia?", ["Conocer y valorar otras culturas", "Evitar el contacto con migrantes", "Difundir rumores", "Burlarse de sus costumbres"], "Conocer otras culturas derriba miedos y prejuicios."],
  ["homofobia", "La homofobia es:", ["El rechazo o la discriminación hacia personas LGBTIQ+", "Un miedo a los animales", "Una preferencia musical", "Discriminación por la edad"], "La homofobia discrimina a las personas por su orientación sexual."],
  ["homofobia", "Usar \"gay\" como insulto en el colegio es:", ["Una expresión homofóbica", "Una broma sin consecuencias", "Lenguaje neutral", "Un cumplido"], "Usar una identidad como insulto normaliza el odio hacia ese grupo."],
  ["homofobia", "Negar un empleo por la orientación sexual de una persona:", ["Es discriminación y vulnera derechos", "Es una decisión válida", "No afecta a nadie", "Es parte de la entrevista"], "La orientación sexual no tiene relación con la capacidad para trabajar."],
  ["homofobia", "¿Qué actitud es inclusiva?", ["Respetar la identidad y orientación de cada persona", "Hacer preguntas invasivas", "Suponer que todos son heterosexuales", "Burlarse en redes sociales"], "Respetar a cada persona tal como es crea espacios seguros."],
  ["general", "¿Qué es la discriminación?", ["Un trato desigual y perjudicial por pertenecer a un grupo", "Elegir entre dos productos", "Una opinión positiva", "Una regla de convivencia"], "Discriminar es tratar peor a alguien por su pertenencia a un grupo."],
  ["general", "El clasismo es discriminación por:", ["Nivel socioeconómico", "Color de ojos", "Gustos musicales", "Estatura"], "El clasismo desprecia a las personas por su dinero o su clase social."],
  ["general", "Si presencias un acto discriminatorio, lo más adecuado es:", ["Apoyar a la víctima y reportarlo", "Grabarlo y reírse", "Ignorarlo", "Unirse al grupo"], "No quedarse callado y apoyar a la víctima frena la discriminación."],
  ["general", "¿Qué es un prejuicio?", ["Una opinión negativa formada sin conocer", "Un juicio en un tribunal", "Un dato estadístico", "Un consejo de un experto"], "Los prejuicios son juicios previos y sin fundamento sobre las personas."],
  ["general", "La discriminación religiosa ocurre cuando:", ["Se trata mal a alguien por sus creencias", "Se celebra una fiesta", "Se estudia historia", "Se visita un templo"], "Todas las personas tienen derecho a su libertad de creencias."],
  ["general", "La empatía ayuda a combatir la discriminación porque:", ["Nos permite ponernos en el lugar del otro", "Nos hace más competitivos", "Evita que hablemos", "Nos separa de los demás"], "Entender lo que siente el otro nos hace tratarlo con respeto."],
];

export const QUESTIONS = RAW.map(([type, q, options, explain], id) => ({ id, type, q, options, explain }));

const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

export function pickQuestion(type, used) {
  let pool = QUESTIONS.filter((q) => q.type === type && !used.has(q.id));
  if (!pool.length) pool = QUESTIONS.filter((q) => !used.has(q.id));
  if (!pool.length) {
    used.clear();
    pool = QUESTIONS;
  }
  const q = pool[Math.floor(Math.random() * pool.length)];
  used.add(q.id);
  const order = shuffle([0, 1, 2, 3]);
  return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(0) };
}
