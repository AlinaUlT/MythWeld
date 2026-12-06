# Changelog

What a person using the app can see, newest first. One line per change, with the date and the
ticket id. Changes nobody can see (tests, refactoring, CI) do not go here; they are in `git log`.

Format:

```
- 2026-12-06 · CONT-162 · Shillelagh's switch now changes the weapon's whole roll: its attack and damage read Wisdom, so Rage's bonus and Reckless Attack's advantage (both Strength) do not reach it. SRD 5.1's club and quarterstaff count as magical while it is on, and SRD 5.2.1's has its own switch for Force damage.
- 2026-12-06 · CONT-159 · A Sorcerer of SRD 5.1 with a Draconic ancestor, from level 6, and a Sorcerer of SRD 5.2.1 with Draconic Sorcery who picks one of five damage types for Elemental Affinity, add their Charisma modifier to damage of that type in the spell's damage roll. The pick for SRD 5.2.1 also gives resistance to that type.
- 2026-12-06 · CONT-158 · The cast panel of a spell with options shows a chip for each one (Fire Shield's warm or chill shield, Arcane Hand's fist or hand, Prismatic Spray's color) and rolls the one pressed, with each option's own growth for a higher slot; Prismatic Wall rolls every layer. Damage that comes later (Acid Arrow, Weird, Tsunami, Storm of Vengeance) is listed with when it comes and has its own roll button. The Library's spell window lists a spell's damage, each option and its growth, and its later damage.
- 2026-12-06 · CONT-173 · A pick that a long rest made swappable (the High Elf's cantrip, a Land Druid's land) is counted on the choices badge, and the "What needs choosing" panel has a "Swap this pick" button that reopens the pick. Prestidigitation is on the cantrip list, so a High Elf can pick it first. Saved files open unchanged.
- 2026-12-06 · CONT-154 · A Paladin or Ranger of SRD 5.2.1 at level 2 who fills the Fighting Style feat no longer has Blessed Warrior or Druidic Warrior waiting, and one who picks the cantrips no longer has the feat waiting. The header's count of what needs choosing counts the pair once.
- 2026-12-06 · CONT-149 · The short frame of the Rest panel has a "A friendly Bard sang" choice (No, or Yes with a d6, d8, d10 or d12 Song of Rest). After a hit die is spent, a character with no Song of Rest of their own can roll the extra die; with a die of their own, the larger of the two counts, once.
- 2026-12-06 · CONT-167 · A character with the Skilled feat of SRD 5.2.1 is offered the 18 skills and the 37 tools together and picks three in any mix; a skill is given as a skill proficiency and a tool as a tool proficiency. Saved files open unchanged.
- 2026-12-06 · CONT-177 · When a spell has raised the hit point maximum (Aid, Heroes' Feast), the hit point bar says so ("(+5 max)"), and the Damage, Heal and Temp HP pad has a line "The maximum is raised by 5 by a spell" with an "End the raise" button. It takes the raised amount away and cuts the hit points to the old maximum.
- 2026-12-06 · CONT-131 · The sheet's rules now know how far a character jumps (a long jump of the Strength score in feet, a high jump of 3 plus the Strength modifier) and what multiplies it: the Boots of Striding and Springing and the Jump spell of SRD 5.1 (tripled), a Monk's Step of the Wind switch (doubled), and the 30-foot leap for 10 feet of movement of the SRD 5.2.1 Boots and Jump spell. With the house rule "variant encumbrance", a load above 5 times Strength takes 10 feet of speed and above 10 times takes 20; the Boots spare the speed from it.

- 2026-12-06 · CONT-157 · A Barbarian's Primal Knowledge (SRD 5.2.1) no longer offers a skill the character already has, and the skill picked stays picked without a warning. A Ranger's Deft Explorer Expertise no longer offers a skill that already has Expertise.
- 2026-12-06 · CONT-175 · A Land Druid of SRD 5.2.1 who picked a land for Circle of the Land Spells has the pick marked as one that may be changed after each long rest (the button to change it comes with CONT-173). Saved files open unchanged.
- 2026-12-06 · CONT-178 · An attuned Ioun Stone of Mastery (SRD 5.1 and SRD 5.2.1) raises the Proficiency Bonus by 1, and an attuned Ioun Stone of Awareness (SRD 5.2.1) gives advantage on Initiative and Perception.
- 2026-12-06 · CONT-181 · A damage roll with a hit's typed dice switched on (Divine Smite's radiant dice) shows "Of it, 18 radiant" under the total, and the roll's record lists the damage by type. Saved rolls open unchanged.
- 2026-12-06 · CONT-165 · In SRD 5.1, Great Weapon Fighting's reroll switch in the damage roll's dialog is now offered only for a melee weapon with the two-handed or the versatile property (a dagger or a longbow no longer shows it). A reroll's replaced faces are kept in the roll's record. Saved rolls open unchanged.
- 2026-12-06 · CONT-186 · A Monk's Deflect Missiles (SRD 5.1), Deflect Attacks (SRD 5.2.1) and Slow Fall (both) are on the damage pad: a button rolls 1d10 plus the Dexterity modifier plus the Monk level (Slow Fall: five times the Monk level) and takes it off the damage typed, with a line that says what it was and what it became.
- 2026-12-06 · CONT-187 · A Life cleric's Preserve Life (SRD 5.1 and SRD 5.2.1) on the Features tab shows "Use and share N hit points" (N is five times the Cleric level), with a number for the hit points you take yourself (up to half your maximum): it spends a Channel Divinity use and heals you by that number.
- 2026-12-06 · CONT-155 · A Fighter's Second Wind on the Features tab has a "Use and heal 1d10 + N" button (N is the Fighter level, in both SRD 5.1 and SRD 5.2.1): it rolls the dice, spends the use and gives the hit points back, never past the maximum.
- 2026-12-06 · CONT-172 · A Druid of SRD 5.2.1 is asked on the Features tab to pick a Primal Order: Magician (one more Druid cantrip, and Wisdom's modifier, at least +1, on Arcana and Nature checks) or Warden (Martial weapons and Medium armor).
- 2026-12-06 · CONT-182 · Dancing Sword, Defender, Dragon Slayer, Giant Slayer, Holy Avenger, Luck Blade, Nine Lives Stealer, the Swords of Life Stealing, Sharpness and Wounding, Berserker Axe, Vicious Weapon, Weapon of Warning, Adamantine Armor, Armor of Resistance, Armor of Vulnerability, Armor of Invulnerability, Demon Armor and Plate Armor of Etherealness have a Base item pick on the Gear tab, as Weapon +1 has. The pick gives the attack or armor class of the base and the item's bonus; SRD 5.2.1's Armor of Invulnerability also gives resistance to bludgeoning, piercing and slashing damage.
- 2026-12-06 · CONT-188 · A Hunter of SRD 5.1 who picked Colossus Slayer is offered a switch in the roll dialog of a weapon's damage: 1d8 on a hit against a creature below its hit point maximum.
- 2026-12-06 · CONT-153 · A Ranger of SRD 5.2.1 at level 2 has a second choice on the Features tab, Druidic Warrior: two Druid cantrips, cast with Wisdom. It is offered beside the Fighting Style feat, not in place of it.
- 2026-12-06 · CONT-174 · A Land Druid of SRD 5.1 at level 10 (Nature's Ward) and a Monk at level 10 (Purity of Body) are immune to poison damage and to the poisoned condition, and their condition immunities note disease (and, for the Druid, elementals and fey).
- 2026-12-06 · CONT-152 · A Rogue's Cunning Strike effects of SRD 5.2.1 now say what the hit does: switch on Poison or Trip in the roll dialog and an "On a hit" line gives the saving throw and its DC (8 + Dexterity modifier + proficiency bonus) and the condition a failed save gives. Uncanny Dodge adds a switch to the hit points pad that halves the hit, rounded down. Steady Aim's switch also sets the Speed to 0. Sneak Attack's melee dice are offered for a finesse weapon only.
- 2026-12-06 · CONT-164 · A character with the Great Weapon Fighting feat of SRD 5.2.1 is offered, in the roll dialog of a two-handed or versatile melee weapon's damage, a switch "a die below 3 counts as 3"; switched on, a 1 or 2 on the weapon's dice counts as a 3 (no second roll) and the dialog lists "Counted as a higher face: …".
- 2026-12-06 · CONT-161 · A character with the Two-Weapon Fighting feat of SRD 5.2.1 is offered, in the roll dialog of a weapon's damage, a switch "on the damage of the extra attack made with a Light weapon, when the modifier is not already added" that adds the ability modifier (nothing when it is negative).
- 2026-12-06 · CONT-163 · The cast panel of a spell a feature gives says what the feature spends: "this feature gives the spell at will: it spends nothing", or "...one use of the feature that gives this spell, and one Pact slot".
- 2026-12-06 · CONT-61 · The app now carries the full SRD 5.1 and SRD 5.2.1: the Library lists 319 and 339 spells, every class, feature, item, monster and rule of both books, and Quick rules opens its topics and rules. It works offline after the first visit. The app opens a little slower (about half a second on first load).
- 2026-12-05 · CONT-84 · A Druid of SRD 5.1 now knows Druidic: it is listed under Languages on the sheet from level 1, and the Library has a Druidic language entry. Saved files open unchanged.
- 2026-12-05 · CONT-139 · The About screen's Support section says "Coming soon" until the support links exist (before, the section was hidden). A link shows in its place once it is set.
- 2026-12-05 · CONT-111 · A Rogue of SRD 5.1 is offered Thieves' Tools as well as its skills when choosing Expertise (two skills, or one skill and Thieves' Tools), and Thieves' Cant is among the languages the Rogue knows. Saved files open unchanged.
- 2026-12-05 · CONT-88 · A Warlock of SRD 5.1 who reaches level 2 is asked to choose invocations on the Features tab: two at levels 2 and 3, three at levels 4 and 5, as the class table says, from the whole list. The ones that give a spell or a bonus (Agonizing Blast, Armor of Shadows and the others) then apply. Saved files of version 27 open unchanged.
- 2026-12-05 · CONT-121 · A magic weapon or armor that is "any" weapon, "any sword" or one of two (Weapon +1 to +3, Armor +1 to +3, Flame Tongue, Frost Brand, Vorpal Sword, and in SRD 5.2.1 the Elven Chain, Dwarven Plate, Oathbow and Hammer of Thunderbolts) has a "Base item" pick on its row of the Gear tab, listing only the items it may be. Until one is picked the row is warned in amber and the item has no attack or armor class; after it, the attack or the armor class is the base item's plus the magic bonus (a Weapon +1 on a longsword attacks as a longsword with +1). Frost Brand gives resistance to fire while attuned.
- 2026-12-05 · CONT-151 · A Paladin of SRD 5.1 is offered Divine Smite's dice in the roll dialog only for the slot levels they have, as "+2d8 radiant damage"; rolling the damage with one switched on spends a slot of that level, and the switch is not offered when every slot of its level is spent. Saved files of version 25 open unchanged.
- 2026-12-05 · CONT-76 · The cast panel of a spell that raises the hit point maximum (Aid, Heroes' Feast) has a button "Raise maximum": it rolls the healing and adds the total to the maximum and the hit points. The breakdown of the maximum shows "Raised by a spell", and a long rest takes it away.
- 2026-12-05 · CONT-104 · A High Elf of SRD 5.2.1 chooses its cantrip from the Wizard list on the Features tab (it was Prestidigitation, fixed). After each long rest the pick is marked as one that may be replaced; the button to replace it comes with CONT-173.
- 2026-12-05 · CONT-150 · A Fighter or Paladin of SRD 5.1 who took Great Weapon Fighting is offered, in the roll dialog of a melee weapon's damage, a switch "With a two-handed or versatile melee weapon held in two hands: reroll a 2 or lower on the weapon's dice"; switched on, a 1 or 2 on the weapon's dice is rolled once more and the new face stands, and the dialog lists "Rerolled: …" under the total. Protection (both classes) is listed as a reaction on the Turn tab.
- 2026-12-05 · CONT-107 · Magic Initiate (SRD 5.2.1): the level 1 spell offered is on a list the two chosen cantrips are on (Cleric, Druid or Wizard), and a second take of the feat has a use of its own, so the Spells tab counts each take's cast once. Saved files of version 21 open unchanged.
- 2026-12-05 · CONT-87 · A spell a feature gives can be cast at will or once with a Pact slot. SRD 5.1's invocations Armor of Shadows, Beast Speech, Eldritch Sight, Fiendish Vigor, Mask of Many Faces and Misty Visions give their spell at will; Thief of Five Fates, Mire the Mind and Sign of Ill Omen give bane, slow and bestow curse once until a long rest, spending a Pact slot. The Spells tab's "From your features" line says "at will, no spell slot" or "1/LR · one Pact slot". Saved files of version 20 open unchanged.
- 2026-12-05 · CONT-142 · Shillelagh (both rulebooks) has a switch: while it is on, a club or quarterstaff attacks and damages with Wisdom instead of Strength and rolls a d8 (2024 rules: d10, d12 and 2d6 at levels 5, 11 and 17).
- 2026-12-05 · CONT-91 · A Fighter or Ranger of SRD 5.1 who took Two-Weapon Fighting is offered, in the roll dialog of a weapon's damage, a switch "on the damage of the second attack of two-weapon fighting" that adds the ability modifier (nothing when it is negative). A Ranger's Natural Explorer adds the proficiency bonus again, as a switch "on a check related to your favored terrain", to a Wisdom or Intelligence skill check the Ranger is proficient in.
- 2026-12-05 · CONT-125 · A spell's window of SRD 5.1 lists, after its classes, the subclasses the SRD's file gives it: Bless reads "Life subclass (2014)" (and "Missing: lore subclass (2014)" when the Lore subclass is not installed). 185 of the 319 spells have one; SRD 5.2.1's spells list none. Saved files of version 19 open unchanged.
- 2026-12-05 · CONT-98 · A Barbarian of SRD 5.2.1 at level 3 has a new choice on the Features tab, Primal Knowledge: one more skill from the Barbarian's list (Animal Handling, Athletics, Intimidation, Nature, Perception, Survival), and five switches, one each for Acrobatics, Intimidation, Perception, Stealth and Survival, that make the check use Strength while Rage is active.
- 2026-12-05 · CONT-89 · The Attacks card on the Combat tab has a line, "Attacks per Attack action", when a character's Attack action makes more than one attack: 2 with Extra Attack from level 5 (Barbarian, Fighter, Monk, Paladin, Ranger, both SRDs), 3 for a Fighter of level 11, 4 at level 20. A long press opens where the number comes from. Extra Attacks from two sources do not add up.
- 2026-12-05 · CONT-95 · A Paladin of SRD 5.2.1 at level 2 has a second choice on the Features tab, Blessed Warrior: two Cleric cantrips (Guidance, Light, Mending, Resistance, Sacred Flame, Spare the Dying, Thaumaturgy), cast with Charisma. It is offered beside the Fighting Style feat, not in place of it.
- 2026-12-05 · CONT-97 · The roll dialog of an ability check, a skill check or an initiative roll offers a Fighter's Tactical Mind (SRD 5.2.1) as a switch, "...: 1d10 on the roll", and adds the d10 to the d20 when it is on.
- 2026-12-05 · CONT-148 · A short rest of a character with Song of Rest (SRD 5.1 Bard) asks for the extra roll once a hit die is spent: "Roll the extra d6" (or type it with "I roll myself"), shown as "Extra d6 rolled N" with "Take back", and listed under what comes back.
- 2026-12-05 · CONT-146 · A Prone character's Conditions card has a switch, "The attacker is within 5 feet". Off, "Attacks against you have disadvantage"; on, "...have advantage". The switch is saved with the character.
- 2026-12-05 · CONT-145 · The Conditions card says what the conditions do to attacks made against the character ("Attacks against you have advantage", "A hit from within 5 feet is a critical hit"), and a tap opens why. A saving throw that fails on its own (Paralyzed's Strength and Dexterity) says "Fails" under its number, and the Skills section says when checks that need sight or hearing fail. In the Roll dialog such a save says "Fails on its own" with the condition's name instead of rolling, and a check offers a "Sight" or "Hearing" switch that, when on, does the same.
- 2026-12-05 · CONT-110 · The roll dialog offers a Rogue's Sneak Attack as a switch, "With advantage, or with an enemy of the target next to it, using a finesse or ranged weapon: +2d6 damage", with the dice of the Rogue's level; SRD 5.2.1's Cunning Strike adds three switches that each take 1d6 away ("-1d6 damage").
- 2026-12-05 · CONT-94 · The roll dialog also offers a hit's extra dice as a switch, "On a melee hit, expending a 1st-level slot: +2d8 damage" (SRD 5.1's Divine Smite); switched on, the dice join the damage roll (doubled on a critical hit). Sacred Weapon (both SRDs) is a switch on a weapon's attack, "+3" at Charisma 16, to turn on for the imbued weapon only.
- 2026-12-04 · CONT-144 · The roll dialog shows a bonus that applies only in a situation (Stonecunning, Artificer's Lore, Dueling, Bracers of Archery) as a switch with its number, "On a check about the origin of stonework: +4"; switched on, the number joins the d20 formula and the total, or, for a damage bonus, the damage roll. Switched off, the roll is the sheet's own number.
- 2026-12-05 · CONT-92 · A Sorcerer's sorcery points on the Features tab have three kinds of button: a spell slot spent for points equal to its level ("Level 2 slot: +2"), points spent for a new slot ("Level 3 slot: 5 points", greyed while the points, or in SRD 5.2.1 the Sorcerer level, are short), and, from level 5 in SRD 5.2.1, "Regain 2 points" (half the Sorcerer level) once until a long rest. A slot made from points adds to that level's slots, shows as "Slots made from points" in the number's breakdown, and a long rest takes it away.
- 2026-12-04 · CONT-85 · A Wizard's Scholar (SRD 5.2.1) now offers only Arcana, History, Investigation, Medicine, Nature and Religion that the Wizard is proficient with, no longer Stealth or any other skill.
- 2026-12-04 · CONT-80 · A feature that lets a spell slot give a use back shows, under its uses, a button for each slot level that has one left ("Level 1 slot, 2 left", or the pact slots) while a use is spent; a tap spends the slot and regains one use as one change with one Undo. SRD 5.2.1's Font of Inspiration has it for Bardic Inspiration; the built-in packs carry no Bard until CONT-61.
- 2026-12-04 · CONT-130 · A feat's prerequisite that asks for a level of a class reads "Warlock level 5" (the class named by its pack) instead of "Level 5 or higher"; a class the packs do not hold shows "Missing: <key>".
- 2026-12-04 · CONT-141 · The Main tab has a "Senses" section with a chip for each sense the character has (Darkvision 60 ft), and the Gear tab shows the carrying capacity (Strength × 15 lb) and warns in amber when what is carried weighs more. Both open their breakdown. The built-in packs give no species a sense yet, so a sense shows once a person sets it by hand.
- 2026-12-04 · CONT-127 · On Quick rules, a topic card opens the topic's window with its rules, a rule card (from the search or a bookmark) opens the rule's window over it, and Close or the topic link steps back. A rule opens even when its book is switched off on Sources. The built-in packs carry no rules yet, so no window shows until CONT-61.
- 2026-12-04 · CONT-38 · Eleven spells of both rulebooks change the sheet while they last, each with a switch that casting turns on: Mage Armor (AC 13 + DEX with no armor), Shield (+5 AC), Shield of Faith (+2), Barkskin (AC at least 16, or 17 in 2024), Longstrider (+10 feet), Haste (double speed, +2 AC, advantage on DEX saves), Fly (60 feet), Spider Climb, Stoneskin (resistance), Darkvision (Darkvision shows as words only until the sheet shows senses) and Pass without Trace (+10 Stealth). Shillelagh is still words.
- 2026-12-04 · CONT-102 · The Library's search field shows one clear button (the page's own), not two: the browser's is hidden, as it already is on the Quick rules search.
- 2026-12-04 · CONT-118 · A rule's card in a Quick rules topic shows a picture for its topic (a footprint for Move, a heart for Hit points, a book for Spells) instead of one scroll for every rule.
- 2026-12-04 · CONT-93 · A Sorcerer's Innate Sorcery now adds 1 to the spell save DC and gives advantage on spell attacks only for the Sorcerer's own spells, so a multiclass Sorcerer/Wizard's Wizard spells get neither. The two switches stay off until turned on.
- 2026-12-04 · CONT-99 · A Barbarian's Rage damage bonus and Reckless Attack's advantage now apply only to attacks made with Strength, so a finesse weapon used with Dexterity gets neither. Reckless Attack has a second switch, "attacks against you", that gives attack rolls against the character advantage.
- 2026-12-04 · CONT-101 · A spell's school and class in the Library show the names their pack gives them: a homebrew school reads "Chronomancy" on the card, in the window's type line, in the school headings and in the filters, and a key the pack has no entity for reads "Missing: <key>".
- 2026-12-05 · CONT-185 · A spell whose own pack lacks its school or class (a homebrew spell using "Evocation") now shows the name another installed pack gives it, on the card, in the window, in the headings and in the filters. A key no pack holds still reads "Missing: <key>".
- 2026-12-04 · CONT-120 · Boots of Striding and Springing, attuned, make a walking speed below 30 feet into 30 (a dwarf's 25 becomes 30) and take no speed away for heavy armor you lack the Strength for. The Goggles of Night and the 2024 Belt of Dwarvenkind give Darkvision, which the sheet does not show yet.
- 2026-12-04 · CONT-126 · With "Prefer 2014" or "Prefer 2024" set in Settings, the Quick rules search leaves out the other edition's copy of a rule both editions have, as the Library lists already do; a rule only the other edition has still shows.
- 2026-12-04 · CONT-124 · Casting a spell switches on its effects, and a long rest, or the end of its concentration, switches them off. The Features tab shows a card "Active spells" and the cast panel a row "Active: <spell>", each with the switch to turn it off by hand. No built-in spell has such an effect until CONT-38.
- 2026-12-04 · CONT-114 · Settings has an About group; its row opens the About screen, which now thanks ITS Theme for the first theme's colours (with a link). The Patreon and tip links come once they exist.
- 2026-12-04 · CONT-115 · A book switched off on the Sources page leaves the Library lists and their search, and Quick rules' topics and search; switched back on, it returns. The Library's own Sources sheet now holds the same switches, so the two agree and the choice is kept after a reload. A link to an entry of a switched-off book still opens it.
- 2026-12-04 · CONT-100 · A spell's window in the Library has a box under its type line with the casting time, the range (with its area: "150 ft (20-ft sphere)"), the components (with the material in words), the material's cost when it has one, and the duration ("Concentration, up to 10 minutes"). All 658 spells of the two rulebooks have it.
- 2026-12-04 · CONT-56 · The Bookmarks page lists what the person bookmarked, newest first: each card has the name, the source badge and the kind ("Spells", or "Quick rules · <topic>"); a tap opens the entry's or the rule's window, and the × on a card removes the bookmark. With none, the page says so. A bookmark whose entry is not in the installed packs shows "Missing: <id>" and can still be removed.
- 2026-12-04 · CONT-55 · An entry's window in the Library has a bookmark button next to Share: a tap keeps the entry on the device, a second tap removes it, and the mark is still there after a reload. The Quick rules rule window has the same button. The Bookmarks page does not list them yet.
- 2026-12-04 · CONT-52 · The Monsters topic of the Library groups its monsters by challenge rating (1/8, 1/4, 1/2, 1, 2 and up), or by creature type or size, and sorts by challenge rating, hit points or armor class. Each card says the rating, sizes and creature type, with marks for legendary actions and a lair; a monster opens with its type line and a box of challenge (with XP), armor class, hit points and speeds. The built-in packs carry no monsters until CONT-61.
- 2026-12-04 · CONT-44 · A spell's window in the Library has a "Who can cast it" list under its text: each class that has the spell with its ruleset, "Cleric (2014)", and the classes of the same spell in the other ruleset after them. Subclasses are not listed yet. A class the installed packs do not hold shows "Missing".
- 2026-12-04 · CONT-58 · Settings has a Library group, "Entries in both editions", with Both, Prefer 2014 and Prefer 2024. With an edition preferred, the Library lists leave out the other edition's copy of an entry both editions have (the 2024 Wizard when 2014 is preferred); an entry only one edition has stays, and each card already carries its edition badge. Both is the first-start choice, and the choice is kept on the device.
- 2026-12-04 · CONT-49 · The Armor, Weapons and Items topics of the Library list their entries. Armor is grouped light, medium, heavy and shields, each card with its armor class and marks for a Strength requirement and stealth disadvantage; weapons are grouped by simple or martial and melee or ranged, each card with its damage and marks for versatile and thrown; items are grouped by category with their cost. A window's box shows the numbers the entry has, and each list can be narrowed.
- 2026-12-04 · CONT-57 · The Sources page lists SRD 5.1 and SRD 5.2.1 with their edition, version and license (a link opens the license text) and a switch for each: both are on at the first start, and a switch is kept on the device. No list reads the switch yet.
- 2026-12-04 · CONT-59 · The About screen (`/about`) shows the attribution of SRD 5.1 and of SRD 5.2.1 word for word, each in a card with its edition badge and a link to the Creative Commons license, and the line "5E compatible." Settings does not link to it yet (CONT-114).
- 2026-12-03 · CONT-46 · The Species topic of the Library lists the races of the 2014 rules under "Races (2014)" and the species of the 2024 rules under "Species (2024)", each card with its sizes and walking speed. An entry opens with its type line and a box of sizes, speeds and creature type; the list can be grouped by size, sorted by speed and filtered by size or creature type.
- 2026-12-04 · CONT-113 · A background's card in the Library names its skills ("Insight, Religion") instead of counting them ("2 skills").
- 2026-12-04 · CONT-51 · The Conditions topic of the Library says how many levels a condition has: Exhaustion reads "6 levels" on its card and in its window, with a "Levels" row. The built-in packs carry Exhaustion only, without its text, until CONT-61.
- 2026-12-03 · CONT-48 · The Feats topic of the Library lists its feats under Origin, General, Fighting Style and Epic Boon (a feat with no category last), each card with its category. A feat's window says its category, lists each prerequisite and says when it can be taken again; the list can be narrowed by category.
- 2026-12-03 · CONT-47 · The Backgrounds topic of the Library says on each card how many skills the background gives. A background opens with the type line "Background" and a box: the ability scores it raises, its feat or feature, its skills, tools and languages, where you pick, "Choose 2". The built-in packs carry the Acolyte and the Soldier until CONT-61.
- 2026-12-03 · CONT-35 · The 2024 species work on the sheet: Dragonborn Breath Weapon, Stonecunning, Giant Ancestry and Adrenaline Rush have uses by your proficiency bonus; damage resistances, Dwarven Toughness, Gnomish Cunning, Large Form and Resourceful (Heroic Inspiration on a long rest) apply; the Elf, Gnome and Tiefling lineages give their spells, cast once without a slot and back on a long rest. Darkvision and flight are still words.
- 2026-12-03 · CONT-45 · A class in the Library opens with its hit die, primary abilities, saving throws and subclass level, its subclasses, and a 20-row level table: proficiency bonus, the features of each level, the class's own columns (Second Wind Uses, say) and its spell slots by spell level; the table scrolls sideways inside its box.
- 2026-12-03 · CONT-43 · The Spells topic of the Library lists its spells under Cantrips, Level 1, Level 2 and so on, each card with its school's icon and the marks V S M, C for concentration and R for ritual, with a legend. Filter narrows by level, school, class, casting time, concentration, ritual and component; Group can also take the school, and Sort the level.
- 2026-12-03 · CONT-53 · Quick rules has a search field and lists its topics as cards. A search lists the rules by name with their topic and source. The built-in packs carry no rules yet, so the page says "No rules are installed yet." until CONT-61; the cards do not open yet.
- 2026-12-03 · CONT-72 · The 2024 spells in the Library have their areas (Fireball's 20-foot sphere, Burning Hands' 15-foot cone, Spirit Guardians' 15-foot emanation, 74 spells), and 17 spells of the two rulebooks roll the damage their words give, not the one half the source lists: Flame Strike's fire and radiant, Ice Storm's bludgeoning and cold, Glyph of Warding's choice of five types, Disintegrate's 10d6 + 40, Magic Missile's 3d4 + 3. Wall of Ice grows by 2d6 per slot level.
- 2026-12-03 · CONT-65 · The cast panel shows a spell's growth and healing the way the rules give them: dice that grow every second slot level, a choice of which damage grows, a cantrip's beams, die, range and extra damage by level, Hit Dice, and healing each turn. A spell that raises the hit point maximum shows its amount; it does not change the maximum yet.
- 2026-12-03 · CONT-19 · An entry in the Library opens in a window over its list: its name (and the other language's name), source badge, Share, the full text with every die tappable to roll, and "See full description" with its source. Close returns to the same list.
- 2026-12-03 · CONT-18 · The Library opens at a topic: a row of 11 topics, a search field that finds a name as you type it (also with a slip), Filter, Sources, Group and Sort. Each entry is a card with its icon, name and source badge. Entries do not open yet.
- 2026-11-11 · CONT-06 · The published fifth-edition pack JSON Schema accepts a `monster`: the stat block of both SRDs, with its scores, armor, hit points, speeds, senses, challenge rating and its traits, actions and legendary actions. The schema version is 11.
- 2026-11-11 · CONT-05 · The published fifth-edition pack JSON Schema accepts the fields a pack needs for the SRD's spells and items that grow or heal in ways the old fields could not hold: a cantrip's growth by level, a spell's growth every other slot level, healing that raises the hit point maximum or comes each turn, a casting stat picked from a list, an item of mounts and vehicles, a magic weapon's base weapon, and a prerequisite by a feature's name.
- 2026-11-11 · CONT-03 · On the player page, Sources, Library, Quick rules and Bookmarks now open their pages instead of saying "Coming later". Each page shows its title and a back arrow and nothing else yet.
- 2026-11-08 · SHEET-86 · The Spells tab shows how many spells a class prepares and how many cantrips it knows, each opening its breakdown; a class without that count shows no number.
- 2026-11-08 · SHEET-85 · A character at full hit points stays at full when a pick raises the maximum: a Hill Dwarf reads 12 of 12, not 11 of 12. A character below full keeps the hit points it has.
- 2026-11-04 · SHEET-76 · The Turn tab lists your feats too: Savage Attacker under Once per turn, and Alert and Defense under Always on with their numbers (Initiative +2, AC +1), each opening its breakdown.
- 2026-11-04 · SHEET-59 · The sheet's ⋯ menu opens Change history: your last 50 changes with the time of each and an Undo for any one of them; a change a later one wrote over waits until that later one is undone.
- 2026-11-04 · SHEET-79 · In edit mode a skill's breakdown links to where its stat comes from, and you can set the stat by hand (Athletics on Dexterity, say) with a note; it has Undo and Remove.
- 2026-11-04 · SHEET-80 · In edit mode a custom item and a custom feature have an Edit button: change the name, the weight and the words, with Undo.
- 2026-11-04 · SHEET-84 · The Hit points pad offers all 13 damage types of the SRD, not one.
- 2026-11-04 · SHEET-83 · The roll dialog calls a weapon attack by the weapon's name, "Greatsword", not by its path.
- 2026-11-04 · SHEET-72 · The Hit points pad can name the damage's type: the character's resistance, vulnerability or immunity to it is shown and applied, and at 0 hit points a critical hit gives two death save failures.
- 2026-11-04 · SHEET-74 · With "I roll myself" on, a short rest's hit die and a spell's damage and healing rolls ask for the faces your dice show and count them.
- 2026-11-04 · SHEET-69 · With "I roll myself" on, the roll dialog asks for the faces your dice show (the d20, and a weapon's damage dice) and counts them, as the dice panel does.
- 2026-11-04 · SHEET-35 · In edit mode the AC breakdown lists each way the base armor class can be worked out (armor, or a feature of your own) with its number, and lets you pick one, or go back to the highest; the pick has Undo.
- 2026-11-04 · SHEET-70 · On a narrow phone the sheet's header no longer cuts the class line when the choices badge shows; the badges go under the class line when they do not fit beside it.
- 2026-11-04 · SHEET-75 · A long web address in a pack's attribution, under See full description, now wraps inside the card.
- 2026-11-04 · SHEET-77 · A button that cannot be pressed now (Items' One less at 1, a coin's − at 0, a form's Save with nothing to save) is drawn faint, with a not-allowed cursor.
- 2026-11-04 · SHEET-78 · A right-click on a number on the sheet opens its breakdown every time, not only the first.
- 2026-11-04 · SHEET-81 · On the sheet the toast with Undo now sits above the dice button and the + button, so both can be tapped while it shows.
- 2026-11-04 · SHEET-82 · The toast after a change goes after 5 seconds also when the toast before it was undone.
- 2026-11-04 · SHEET-57 · In edit mode you can add a section of your own, such as Mounts or Pets, as a tab after the built-in ones, with entries of a name and free text (a companion's stat block among them); each add and remove has Undo.
- 2026-11-04 · SHEET-52 · In edit mode a + button adds a custom item (name, weight, how many, description) to the Gear tab or a custom feature (name, description) to the Features tab, as text only; each has Undo, and a custom feature can be removed.
- 2026-11-04 · SHEET-29 · When your species or race and your background both raise ability scores, the new-character form warns and a popup lets you take one, both or neither; the live numbers follow each tick, and Create stays on.
- 2026-11-04 · SHEET-58 · The sheet's ⋯ menu lists the character's actions: Export, Copy and Delete work from it (Delete goes back to My characters, with Undo); Level up, Link for the DM, Transfer, Rules options and Change history show as coming later.
- 2026-11-04 · SHEET-34 · In edit mode a number's breakdown has an "Override by hand" form: type the number you want and a note, or remove the edit; each is one change with Undo, the breakdown shows it as a manual edit, and every number that reads it follows.
- 2026-11-04 · SHEET-51 · The Gear tab shows your coins, cp sp ep gp pp, each with − and + buttons for steps of 1 and 10, and Undo.
- 2026-11-04 · SHEET-49 · The Turn tab lists what you can do on your turn from your features, grouped by when you use them, with your weapon attacks under Action and the uses a feature has left.
- 2026-11-04 · SHEET-47 · A tap on a spell opens the cast panel: its summary and full text, what forbids a cast now, the dice at the slot you pick, the slot or no slot, and Cast with Undo; a new concentration spell asks before it ends the old one.
- 2026-11-04 · SHEET-45 · The Rest button opens the two rests: each lists what comes back before you confirm, a short rest spends hit dice you roll, a long rest in the 2014 rules reminds you that exhaustion goes down only if the character ate and drank; each rest is one change with Undo.
- 2026-11-04 · SHEET-73 · The Escape key closes only the panel on top: with the roll dialog over the number pad, the first press closes the dialog and the second closes the pad.
- 2026-11-04 · SHEET-71 · A change made inside an open panel shows its "Undo" toast at the top of the screen, above the panel, so you can undo it without closing the panel.
- 2026-11-04 · SHEET-44 · The Combat tab lists your equipped weapons' attacks: tap the attack bonus to roll it, with the damage dice, damage bonus, type and weapon mastery.
- 2026-11-04 · SHEET-43 · The Combat tab follows a dying character: death save circles, a roll in the roll dialog that applies the result, Stabilize, first aid for a knocked-out character, and a revival for the dead.
- 2026-11-04 · SHEET-40 · The Damage and Heal buttons open a number pad: type an amount, see the hit points before and after, and apply it, with Undo; Temp HP too, a knock-out where your rules have it, and the concentration save after damage.
- 2026-11-04 · SHEET-42 · Conditions can be added to the character from the sheet and ended, each with its level and description; exhaustion at its highest level says it is death.
- 2026-11-04 · SHEET-41 · The Combat tab shows the spell you concentrate on until it ends, with a button to end it (and Undo).
- 2026-11-03 · SHEET-46 · The Spells tab shows spellcasting at a glance, the slot grid (tap a circle to spend or give back a slot), each class's prepared and known spells and the spells your features grant, with their edition.
- 2026-11-03 · SHEET-50 · The Gear tab lists what you carry with its weight; switch an item worn or attuned and AC and attacks change at once, set how many, put an item inside another, or remove it, each with Undo.
- 2026-11-03 · SHEET-48 · The Features tab groups features under the species, each class with its subclass, the background and your own feats; each opens its description, and uses and switches work in place.
- 2026-11-03 · SHEET-36 · The choices badge on the sheet opens a list of every choice still to make; each is answered in place, with Undo.
- 2026-11-03 · SHEET-39 · Tap an ability, save, skill or initiative on the sheet to roll it: the d20 of its mode (advantage, disadvantage, inspiration in 2014), the dice shown, the total, every roll kept in the log.
- 2026-11-03 · SHEET-33 · Long-press a number on the sheet to see where it comes from: each part with its source, and a manual edit marked as one.
- 2026-11-03 · SHEET-32 · The Main tab shows the ability tiles, the saving throws, the skills grouped by their stat with proficiency dots, and the passive checks.
- 2026-11-03 · SHEET-28 · The new-character form's Equipment step adds items with a quantity, and warns when an item is of the other edition or in no ticked pack.
- 2026-MM-DD · AREA-NN · What a person can now see, in one sentence.
```

---

- 2026-11-03 · SHEET-26 · My characters has Import file: it reads a character file, migrates an
  older one, refuses one that fails its checks with the reason, and never replaces a character it
  already has.
- 2026-11-03 · SHEET-56 · Tap the token on the sheet to choose an image of the character, an
  animated picture or a short video included, and a frame; it is cut round and stays on the
  device. My characters shows it too.
- 2026-11-03 · SHEET-53 · The About tab shows the species and lineage, background, size,
  alignment, languages and the armor, weapon, tool and skill proficiencies; the alignment is
  written in edit mode.
- 2026-11-03 · SHEET-55 · The header shows inspiration as stars; a tap on an empty star gains one
  and a tap on a filled star spends one, with Undo; the edition's own maximum shows beside the
  stars when the house rule allows more.
- 2026-11-03 · SHEET-54 · The Notes tab keeps free text: it is saved when the field loses focus,
  with a "Note saved" toast and Undo.
- 2026-10-29 · SHEET-25 · A character on My characters swiped left, or its ⋯, opens its
  Actions: Copy makes a copy, Export saves it as a file, and Delete removes it with Undo; Link for
  the DM and Transfer are marked as coming later.
- 2026-10-29 · SHEET-68 · Settings can show distances in squares of 5 feet; the sheet's speed
  follows.
- 2026-10-29 · SHEET-30 · A character opens its sheet: the name, class and level, edition, AC,
  initiative, speed, proficiency, passive Perception and, for a caster, the spell save DC and
  attack pinned at the top; hit points with temporary ones in their own colour, Damage, Heal and
  eight tabs pinned at the bottom. The tabs are still empty.
- 2026-10-29 · SHEET-27 · New character makes a character by hand: rules base and packs, name,
  race or species, background, classes and levels, and any ability scores, with the live AC, hit
  points and initiative pinned at the bottom; warnings show in amber and never block Create.
- 2026-10-29 · SHEET-38 · The dice page rolls any count of any die, a modifier, or any formula
  typed with d or к, fairly; it keeps the person's own dice, shows the last roll's faces and the
  earlier rolls, and with "I roll myself" on counts the faces the person types.
- 2026-10-29 · SHEET-13 · Settings chooses dark or light colours, stops animations, picks feet
  or metres and pounds or kilograms, and turns on "I roll myself"; each choice is kept on the
  device and already holds when the app opens.
- 2026-10-29 · SHEET-24 · My characters lists the characters saved on the device, newest change
  first, each with its edition, species and classes; a character that cannot open says why.
- 2026-10-29 · SHEET-12 · The player page shows six sections: Characters, with how many are
  saved, opens the list; Sources, Library, Dice roll, Quick rules and Bookmarks are marked as
  coming later.
- 2026-10-29 · SHEET-11 · The app opens on a start page with Player and DM (DM coming later)
  instead of the bottom bar; every page has a back arrow, and the gear opens Settings.
- 2026-10-29 · SHEET-06 · Text is set in Inter and headings in EB Garamond on every device,
  offline too, with Latin and Cyrillic letters.
- 2026-10-28 · SHEET-03 · The bottom bar takes the dock's look: the surface colour with a soft
  shadow above it.
- 2026-10-28 · SHEET-01 · The app paints with the mockups' colours: their light values, and
  placeholder dark ones, still dark by default; the icon and the splash screen take the new dark
  background.
- 2026-10-13 · ENG-66 · The published fifth-edition pack JSON Schema asks for
  `systemSchemaVersion` 8, and a recovery may name `revive`, coming back to life; a pack of
  version 7 still opens in the app.
- 2026-10-05 · ENG-68 · The published fifth-edition pack JSON Schema asks for
  `systemSchemaVersion` 7; a pack of version 6 still opens in the app.
- 2026-10-03 · ENG-65 · The published fifth-edition pack JSON Schema asks for
  `systemSchemaVersion` 6; a pack of version 5 still opens in the app.
- 2026-10-03 · ENG-61 · The published fifth-edition pack JSON Schema asks for `schemaVersion` 2,
  and a condition may say what a rest takes from its level (`recovery`); a pack of version 1 still
  opens in the app.
- 2026-10-03 · ENG-58 · The published fifth-edition pack JSON Schema asks for
  `systemSchemaVersion` 3; a pack of version 2 still opens in the app.
- 2026-10-03 · ENG-53 · The fifth-edition pack schema accepts a spell's `healing`: a roll formula,
  and whether it gives hit points or temporary hit points. `@mod` in a spell's formulas is the
  modifier of the stat it is cast with.
- 2026-10-02 · ENG-16 · The fifth-edition pack schema accepts a `mastery` proficiency: the kinds of
  weapons whose mastery property a character uses.
- 2026-10-02 · ENG-47 · The published fifth-edition pack JSON Schema asks for
  `systemSchemaVersion` 2.
- 2026-10-02 · ENG-38 · The public link serves the JSON Schema of a fifth-edition content pack, at
  `schema/5e/pack.schema.json`: an editor or a validator checks a pack written by hand with it.
- 2026-09-28 · SETUP-08 · The app has a public link: https://alinault.github.io/MythWeld/. It
  updates by itself after every change that passes the checks.
- 2026-09-28 · SETUP-07 · The app can be installed to the home screen, with its own icon, and opens
  with no network after the first visit.
- 2026-09-27 · SETUP-04 · The app opens dark, with a bottom bar of four tabs: Characters, Library,
  Dice, Settings. Each tab shows only its title.
