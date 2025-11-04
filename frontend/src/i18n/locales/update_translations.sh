#!/bin/bash

# Update French translations
sed -i '
/roundsTab: .Rondes.,$/a\      bracketTab: '\''Tableau'\'',
/matchFormat: .Format de match.,$/a\      structure: '\''Structure du tournoi'\'',\n      topCutPlayers: '\''joueurs'\'',
' fr.ts

# Add structure fields to form section in fr.ts
sed -i '
/bestOf5: .Best of 5.,$/,/startDate: .Date de début.,$/{ 
  /startDate: .Date de début.,$/i\      structure: '\''Structure du tournoi'\'',\
      structureRequired: '\''Structure du tournoi *'\'',\
      structureSwiss: '\''Rondes suisses'\'',\
      structureSingleElimination: '\''Élimination directe'\'',\
      structureHybrid: '\''Hybride (Suisse + Top Cut)'\'',\
      structureSwissHelp: '\''Tous les joueurs s\\'\''affrontent en plusieurs rondes. Les appariements sont calculés selon le système suisse.'\'',\
      structureSingleEliminationHelp: '\''Élimination directe : perdez une fois et vous êtes éliminé. Idéal pour les tournois courts.'\'',\
      structureHybridHelp: '\''Commencez par des rondes suisses, puis lancez un tableau d\\'\''élimination Top Cut avec les meilleurs joueurs.'\'',\

}
' fr.ts

echo "Translations updated!"
