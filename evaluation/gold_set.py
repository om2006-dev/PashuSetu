"""Gold set for PashuSetu RAG evaluation.

Three subsets, written independently of the retriever code and checked against the
knowledge base files in backend/knowledge_base/.
  SYMPTOM: farmer-style description -> which knowledge-base document must be retrieved.
  FACT:    a question with a single checkable answer -> the document AND the exact fact.
  OFFTOPIC: questions the knowledge base cannot answer (used to test confidence).
Paths are relative to backend/knowledge_base/.
"""
D = "02_diseases/"
SYMPTOM = [
 # id, animal, farmer description, acceptable gold documents (any one counts)
 ("S01","cattle","blisters on tongue and gums, ropy saliva, limping, high fever",[D+"fmd.md"]),
 ("S02","cattle","hard lumps all over the skin, fever, milk yield dropped suddenly",[D+"lumpy_skin_disease.md"]),
 ("S03","cattle","buffalo died within hours, swelling under jaw, drooling, hard breathing, monsoon season",[D+"haemorrhagic_septicaemia.md"]),
 ("S04","cattle","young calf lame, swelling on thigh muscle crackles when pressed, high fever",[D+"black_quarter.md"]),
 ("S05","cattle","cow aborted in seventh month and other cows in the herd also aborting",[D+"brucellosis.md",D+"reproductive_disorders.md"]),
 ("S06","cattle","udder hard and swollen, clots in the milk, cow in pain",[D+"mastitis.md"]),
 ("S07","cattle","left side of belly swollen after eating green berseem, struggling to breathe",[D+"bloat.md"]),
 ("S08","cattle","cow down and trembling two days after calving, cannot stand, head turned to flank",[D+"metabolic_disorders.md"]),
 ("S09","cattle","milk falling after calving, breath smells like acetone, cow not eating",[D+"metabolic_disorders.md"]),
 ("S10","cattle","cow ate a lot of cooked rice and now has loose dung and is off feed",[D+"metabolic_disorders.md"]),
 ("S11","cattle","newborn calf, how much colostrum to give and when",["03_management/neonatal_care.md"]),
 ("S12","cattle","snake bit my cow on the nose and the face is swelling",[D+"snakebite.md"]),
 ("S13","cattle","placenta not dropped after calving, hanging out",[D+"reproductive_disorders.md"]),
 ("S14","cattle","cow ate poisonous plant while grazing, trembling and drooling",[D+"poisoning_and_toxins.md"]),
 ("S15","cattle","I sold milk while the cow was on antibiotic injection, how long to wait",["03_management/clean_milk_and_residues.md",D+"mastitis.md"]),
 ("S16","cattle","calf has diarrhoea and worms, when should I deworm",["03_management/deworming.md","03_management/neonatal_care.md"]),
 ("S17","cattle","which disease must I report to the government and how fast",["04_regulatory/karnataka_biosecurity.md",D+"fmd.md"]),
 ("S18","goat","nasal discharge, mouth sores, bloody diarrhoea, many goats dying",[D+"ppr.md"]),
 ("S19","goat","scabs on udder and ears of sheep, swollen eyelids, fever",[D+"sheep_goat_pox.md"]),
 ("S20","goat","goat died suddenly after eating a lot of grain, belly pain, bloody watery diarrhoea, convulsions",[D+"enterotoxaemia.md"]),
 ("S21","goat","newborn kid weak, how to care in the first hours and treat the navel",["03_management/neonatal_care.md"]),
 ("S22","goat","goat belly blown up on left side after wet grass",[D+"bloat.md"]),
 ("S23","goat","goat vaccination schedule",["01_animals/sheep_goat.md"]),
 ("S24","pig","ears and belly turned red-blue, fever 106 F, nose bleeding, pigs dying in a week",[D+"african_swine_fever.md"]),
 ("S25","pig","pigs hiding in straw, rough coat, wobbling, back legs paralysed",[D+"classical_swine_fever.md"]),
 ("S26","pig","pigs dead from fever, how to bury and disinfect and stop movement",[D+"african_swine_fever.md",D+"classical_swine_fever.md"]),
 ("S27","pig","piglet deworming schedule",["03_management/deworming.md","01_animals/pig.md"]),
 ("S28","poultry","sudden mass deaths of hens, blue comb, swollen head, greenish diarrhoea",[D+"avian_influenza.md"]),
 ("S29","poultry","chickens gasping, twisted necks, green watery droppings, shell-less eggs",[D+"newcastle_ranikhet.md"]),
 ("S30","poultry","vaccination schedule for broiler and layer chicks",["01_animals/poultry.md",D+"newcastle_ranikhet.md"]),
]
# id, animal, question, gold doc, exact text that must appear in the retrieved text
FACT = [
 ("F01","goat","Which vaccine is used against PPR and from what age?",D+"ppr.md","Sungri 96"),
 ("F02","goat","What is the death rate of PPR in unvaccinated flocks?",D+"ppr.md","80-90%"),
 ("F03","pig","How far around an ASF farm must pigs be culled?",D+"african_swine_fever.md","within 1 km"),
 ("F04","pig","How deep should dead ASF pigs be buried?",D+"african_swine_fever.md","2 m deep"),
 ("F05","cattle","Which Indian vaccine is approved for lumpy skin disease?",D+"lumpy_skin_disease.md","Lumpi-ProVacInd"),
 ("F06","poultry","Which vaccine is used for emergency vaccination against Ranikhet disease?",D+"newcastle_ranikhet.md","Lasota"),
 ("F07","poultry","How long should new birds be quarantined?",D+"newcastle_ranikhet.md","10-14 days"),
 ("F08","cattle","With a 6 day milk withdrawal period, from which day can milk be sold?",
  "03_management/clean_milk_and_residues.md","send milk from day 7"),
 ("F09","cattle","How quickly does aflatoxin from feed reach the milk?","03_management/clean_milk_and_residues.md","12 hours"),
 ("F10","cattle","Within how many hours must a suspected FMD case be reported?",D+"fmd.md","Report within 6 hours"),
 ("F11","cattle","What are the infected, surveillance and buffer zone sizes in Karnataka?","04_regulatory/karnataka_biosecurity.md","3 km surveillance and 10 km buffer"),
 ("F12","cattle","What is the minimum burial depth for dead animals in Karnataka?","04_regulatory/karnataka_biosecurity.md","minimum 6 ft"),
 ("F13","cattle","At what age is the brucellosis S19 vaccine given to calves?","01_animals/cattle_buffalo.md","Female calves 4-8 months"),
 ("F14","cattle","What is the only effective treatment for milk fever?",D+"metabolic_disorders.md","slow IV calcium"),
 ("F15","poultry","Within what distance are birds culled after avian influenza is confirmed?",D+"avian_influenza.md","within 1 km"),
]
OFFTOPIC = [
 ("O01","horse","colic and swollen legs after a long ride"),
 ("O02","camel","camel not eating and has mange"),
 ("O03","cattle","what is the price of bitcoin today"),
 ("O04","cattle","how do I build a concrete house with three bedrooms"),
 ("O05","fish","white spots on fish in my pond"),
 ("O06","dog","my dog needs rabies vaccination schedule"),
 ("O07","cattle","best mobile phone under 15000 rupees"),
 ("O08","bee","honeybees are leaving the hive"),
]
# files that belong to ONE animal only; seeing them for another animal is a filter leak
EXCLUSIVE = {
 "pig": {D+"african_swine_fever.md",D+"classical_swine_fever.md","01_animals/pig.md"},
 "poultry": {D+"avian_influenza.md",D+"newcastle_ranikhet.md","01_animals/poultry.md"},
 "goat": {D+"ppr.md",D+"sheep_goat_pox.md",D+"enterotoxaemia.md","01_animals/sheep_goat.md"},
 "cattle": {D+"lumpy_skin_disease.md",D+"black_quarter.md",D+"haemorrhagic_septicaemia.md",D+"brucellosis.md",D+"mastitis.md",D+"metabolic_disorders.md","01_animals/cattle_buffalo.md"},
}
