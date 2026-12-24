/**
 * Every piece of text the site shows, in English and in Spanish.
 *
 * Both tables must have exactly the same keys (tests/i18n.test.js checks).
 * {curly} words are filled in by the code, so keep them as they are.
 * People's names are never translated; they come from people.json.
 */
export const STRINGS = {
  en: {
    "meta.title": "Rivadeneira Family Tree",
    "meta.description":
      "Interactive family tree of the Rivadeneira family — explore generations from Victor Rivadeneira to the present.",

    "app.title": "Rivadeneira Family",
    "app.subtitle": "Family History & Connections",
    "app.backToTree": "Family Tree",
    "app.backToTreeShort": "Tree",
    "app.previewBanner":
      "Preview only: notes you send here go nowhere. On the real site they go to {owner}’s email.",

    "tree.tapHint": "Tap again to view profile · Tap elsewhere to dismiss",
    "tree.searchPlaceholder": "Search for a person...",
    "tree.search": "Search",
    "tree.noResults": "No results found",
    "tree.branchBoth": "Both",
    "tree.branchRoot": "Root",
    "tree.sendCorrection": "Send {owner} a correction",
    "tree.zoomIn": "Zoom In",
    "tree.zoomOut": "Zoom Out",
    "tree.resetView": "Reset View",
    "tree.expandAll": "Expand All",
    "tree.collapseAll": "Collapse All",
    "tree.legendGender": "Gender",
    "tree.legendMale": "Male",
    "tree.legendFemale": "Female",
    "tree.legendBranch": "Branch",
    "tree.legendInteraction": "Interaction",
    "tree.legendHover": "Hover = ancestry",
    "tree.hint":
      "Scroll to zoom · Shift+Scroll to pan sideways · Drag to pan · Hover to trace ancestry · Click to view profile · Ctrl+F to search",

    "profile.notFoundTitle": "Person not found",
    "profile.notFoundBody": "No record found for “{id}”",
    "profile.backToTree": "Back to Family Tree",
    "profile.born": "Born {year}",
    "profile.died": "Died {year}",
    "profile.datesUnknown": "Dates unknown",
    "profile.about": "About",
    "profile.parents": "Parents",
    "profile.spouseMale": "Spouse",
    "profile.spouseFemale": "Spouse",
    "profile.marriages": "Marriages",
    "profile.childrenFromMarriage": "Children from this marriage:",
    "profile.noChildrenFromMarriage": "No children from this marriage",
    "profile.siblings": "Siblings",
    "profile.fullSiblings": "Full siblings",
    "profile.halfSiblings": "Half-siblings",
    "profile.children": "Children",

    "suggest.thanks": "Thank you!",
    "suggest.sentPreview":
      "This is only a preview, so nothing was sent. On the real site, {owner} gets your note by email.",
    "suggest.sent": "{owner} got your note and will update the tree.",
    "suggest.close": "Close",
    "suggest.titlePerson": "Send {owner} a correction about {person}",
    "suggest.titleGeneral": "Send {owner} a note",
    "suggest.lead": "Something wrong or missing? Write it in your own words.",
    "suggest.about": "Who is it about?",
    "suggest.aboutExample": "For example: Tía Andrea",
    "suggest.note": "Your note",
    "suggest.noteExample":
      "For example: She was born in 1952 in Lima, and she also had a son named Luis.",
    "suggest.name": "Your name",
    "suggest.contact": "Your email or phone (optional, so {owner} can reply)",
    "suggest.sending": "Sending…",
    "suggest.send": "Send",
    "suggest.cancel": "Cancel",

    "error.message_required": "Please write your note first",
    "error.name_required": "Please add your name",
    "error.message_too_long": "That note is too long",
    "error.fields_too_long": "Please shorten your name or contact",
    "error.network": "Couldn't send. Please check your internet connection and try again.",
    "error.send_failed": "Couldn't send just now. Please try again, or tell {owner} directly.",
  },

  es: {
    "meta.title": "Árbol genealógico de la familia Rivadeneira",
    "meta.description":
      "Árbol genealógico interactivo de la familia Rivadeneira: explora las generaciones desde Victor Rivadeneira hasta hoy.",

    "app.title": "Familia Rivadeneira",
    "app.subtitle": "Historia y lazos familiares",
    "app.backToTree": "Árbol genealógico",
    "app.backToTreeShort": "Árbol",
    "app.previewBanner":
      "Solo vista previa: las notas que envíes aquí no llegan a nadie. En el sitio real llegan al correo de {owner}.",

    "tree.tapHint": "Toca otra vez para ver el perfil · Toca fuera para cerrar",
    "tree.searchPlaceholder": "Buscar a una persona...",
    "tree.search": "Buscar",
    "tree.noResults": "No se encontraron resultados",
    "tree.branchBoth": "Ambas",
    "tree.branchRoot": "Raíz",
    "tree.sendCorrection": "Enviar una corrección a {owner}",
    "tree.zoomIn": "Acercar",
    "tree.zoomOut": "Alejar",
    "tree.resetView": "Restablecer la vista",
    "tree.expandAll": "Expandir todo",
    "tree.collapseAll": "Contraer todo",
    "tree.legendGender": "Género",
    "tree.legendMale": "Hombre",
    "tree.legendFemale": "Mujer",
    "tree.legendBranch": "Rama",
    "tree.legendInteraction": "Interacción",
    "tree.legendHover": "Pasar el cursor = ascendencia",
    // Kept no wider than the English line: it sits on one line between the
    // buttons at the top of the tree (computers only).
    "tree.hint":
      "Desplazar: zoom · Mayús+desplazar: de lado · Arrastrar: mover · Cursor encima: ascendencia · Clic: perfil · Ctrl+F: buscar",

    "profile.notFoundTitle": "No se encontró a la persona",
    "profile.notFoundBody": "No hay ningún registro de “{id}”",
    "profile.backToTree": "Volver al árbol genealógico",
    "profile.born": "Nació en {year}",
    "profile.died": "Falleció en {year}",
    "profile.datesUnknown": "Fechas desconocidas",
    "profile.about": "Biografía",
    "profile.parents": "Padres",
    "profile.spouseMale": "Esposo",
    "profile.spouseFemale": "Esposa",
    "profile.marriages": "Matrimonios",
    "profile.childrenFromMarriage": "Hijos de este matrimonio:",
    "profile.noChildrenFromMarriage": "Sin hijos de este matrimonio",
    "profile.siblings": "Hermanos",
    "profile.fullSiblings": "Hermanos de padre y madre",
    "profile.halfSiblings": "Medios hermanos",
    "profile.children": "Hijos",

    "suggest.thanks": "¡Gracias!",
    "suggest.sentPreview":
      "Esto es solo una vista previa, así que no se envió nada. En el sitio real, {owner} recibe tu nota por correo.",
    "suggest.sent": "{owner} recibió tu nota y actualizará el árbol.",
    "suggest.close": "Cerrar",
    "suggest.titlePerson": "Enviar a {owner} una corrección sobre {person}",
    "suggest.titleGeneral": "Enviar una nota a {owner}",
    "suggest.lead": "¿Hay algo incorrecto o que falta? Escríbelo con tus propias palabras.",
    "suggest.about": "¿Sobre quién es?",
    "suggest.aboutExample": "Por ejemplo: Tía Andrea",
    "suggest.note": "Tu nota",
    "suggest.noteExample":
      "Por ejemplo: Nació en 1952 en Lima y también tuvo un hijo llamado Luis.",
    "suggest.name": "Tu nombre",
    "suggest.contact": "Tu correo o teléfono (opcional, para que {owner} pueda responderte)",
    "suggest.sending": "Enviando…",
    "suggest.send": "Enviar",
    "suggest.cancel": "Cancelar",

    "error.message_required": "Primero escribe tu nota",
    "error.name_required": "Por favor, escribe tu nombre",
    "error.message_too_long": "La nota es demasiado larga",
    "error.fields_too_long": "Por favor, acorta tu nombre o tu contacto",
    "error.network": "No se pudo enviar. Revisa tu conexión a internet e inténtalo de nuevo.",
    "error.send_failed":
      "No se pudo enviar en este momento. Inténtalo de nuevo o avísale a {owner} directamente.",
  },
};
