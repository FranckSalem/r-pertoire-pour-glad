// Messages d'encouragement de départ (tous modifiables dans l'application) et rappels préréglés.
const CATS_MSG = ['Motivation', 'Répétition', 'Merci', 'Rappel à l\'ordre'];
const MESSAGES = [
['Motivation', "Bonjour l'équipe ! Nouvelle semaine, nouveaux chants. Prenez dix minutes par jour pour écouter la liste : c'est peu, et ça change tout."],
['Répétition', "Petit rappel : apprenez votre partie à la maison. La répétition sert à mettre les voix ensemble, pas à découvrir le chant."],
['Motivation', "Un groupe avance au rythme de ceux qui s'aident. Si un frère ou une sœur du groupe a du mal avec sa voix, appelle-le aujourd'hui."],
['Merci', "Merci à chacun pour les efforts de ces derniers jours. Ça s'entend, et ça donne envie d'aller plus loin."],
['Répétition', "Avant de chanter fort, chantons juste. Avant de chanter juste, écoutons-nous. Bonne préparation à tous !"],
['Rappel à l\'ordre', "Chers tous, l'heure de la répétition est l'heure où on commence, pas l'heure où on arrive. Merci de respecter le temps des autres."],
['Motivation', "Personne ici n'est « juste une voix ». Quand tu manques, il manque une couleur à l'ensemble. On compte sur toi."],
['Répétition', "Exercice du jour : chante ta partie sans la musique, enregistre-toi, réécoute. Tu entendras tout de suite ce qu'il faut corriger."],
['Merci', "Un merci spécial aux musiciens et aux techniciens, ceux qu'on applaudit rarement. Sans vous, rien ne tient."],
['Motivation', "On ne cherche pas à être parfaits, on cherche à être prêts. Encore un petit effort cette semaine !"],
['Rappel à l\'ordre', "Si tu as un empêchement, préviens avant, pas après. Un simple message permet au groupe de s'organiser."],
['Répétition', "Travaillez les paroles par cœur cette semaine. Quand les yeux quittent le papier, le chant arrive au public."],
['Motivation', "Les grandes harmonies se construisent avec de petites habitudes. Cinq minutes d'échauffement, chaque jour."],
['Merci', "Je suis fier de cette équipe. Merci pour votre temps, votre patience et votre bonne humeur."],
['Répétition', "Attention aux débuts et aux fins de phrase : c'est là qu'on entend si un groupe respire ensemble."],
['Motivation', "Fatigué ? C'est normal. Repose ta voix, bois de l'eau, et reviens demain. Le groupe est là pour te porter aussi."],
['Rappel à l\'ordre', "La liste des chants est dans le groupe. Merci de confirmer que tu l'as bien vue et que tu as commencé à travailler."],
['Motivation', "Venez à la prochaine répétition avec le sourire et une idée. Chacun peut proposer, chacun est écouté."],
];
const REGLES = [
{id:'r-prep', cat:'repertoire', title:"Prépare la liste des chants", text:"", days:[3,5], times:["19:00"], alarm:false},
{id:'r-sam', cat:'repertoire', title:"Liste des chants à envoyer", text:"", days:[6], times:["09:00","14:00","20:00"], alarm:false},
{id:'r-dim', cat:'repertoire', title:"Dernier jour pour la liste des chants", text:"", days:[7], times:["06:30","13:00","16:00","19:00","21:00"], alarm:false},
{id:'r-fin', cat:'repertoire', title:"Envoie la liste maintenant", text:"", days:[7], times:["22:30","23:15","23:40"], alarm:true},
{id:'c-jeu', cat:'communique', title:"Point sur les communiqués", text:"As-tu une annonce à préparer pour l'équipe ?", days:[2,4], times:["18:00"], alarm:false},
{id:'c-we', cat:'communique', title:"Communiqués du week-end", text:"Vérifie que toute l'équipe a reçu les informations.", days:[6,7], times:["07:30","17:00"], alarm:false},
{id:'m-lun', cat:'message', title:"Encourage l'équipe", text:"", days:[1,3,5], times:["07:00"], alarm:false},
{id:'m-we', cat:'message', title:"Un mot pour l'équipe", text:"", days:[6,7], times:["10:30","18:15"], alarm:false},
];
