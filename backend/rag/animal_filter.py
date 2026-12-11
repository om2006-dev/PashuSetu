import re

ANIMALS = {
    "poultry": r"hen|chicken|chick|bird|flock|poultry|duck|turkey|quail|rooster|broiler|layer",
    "pig": r"pig|piglet|swine|boar|sow|hog|pork",
    "goat": r"goat|sheep|lamb|kid|ewe|ram|mutton",
    "cattle": r"cow|calf|calves|bull|cattle|buffalo|heifer|ox|bovine|milk|dairy",
}


def normalize_animal(text):
    """Map user or model text to a knowledge base label, or None if unrecognised."""
    text = str(text).lower()
    for label, pattern in ANIMALS.items():
        if re.search(rf"\b({pattern})s?\b", text):
            return label
    return None


def animal_flags(animal_type):
    """Turn a label such as "cattle|goat" or "all" into one boolean per animal."""
    labels = animal_type.split("|")
    return {f"for_{a}": a in labels or "all" in labels for a in ANIMALS}
