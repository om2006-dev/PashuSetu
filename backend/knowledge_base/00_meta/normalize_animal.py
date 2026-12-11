import re
ANIMAL_MAP = {
    "poultry": r"hen|chicken|chick|bird|flock|poultry|duck|turkey|quail|rooster|broiler|layer",
    "pig": r"pig|piglet|swine|boar|sow|hog|pork",
    "goat": r"goat|sheep|lamb|kid|ewe|ram|mutton",
    "cattle": r"cow|calf|calves|bull|cattle|buffalo|heifer|ox|bovine|milk|dairy",
}
def normalize_animal(animal_type):
    text = str(animal_type).lower()
    for label, pat in ANIMAL_MAP.items():
        if re.search(rf"\b({pat})s?\b", text):
            return label
    return "unknown"
