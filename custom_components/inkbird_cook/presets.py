"""Food presets: target temperatures by doneness, and rest times.

Targets are pull temperatures in °F, where meat comes off the heat. Rest raises the
centre a few more degrees. Poultry and ground meat use the USDA safe minimums.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class Doneness:
    """One doneness level of a food."""

    id: str
    name: str
    target_f: int


@dataclass(frozen=True, slots=True)
class Food:
    """A food with its doneness levels."""

    id: str
    name: str
    category: str
    rest_minutes: int
    doneness: tuple[Doneness, ...]


def _steak_levels(rare: int) -> tuple[Doneness, ...]:
    return (
        Doneness("rare", "Rare", rare),
        Doneness("medium_rare", "Medium rare", rare + 10),
        Doneness("medium", "Medium", rare + 20),
        Doneness("medium_well", "Medium well", rare + 25),
        Doneness("well", "Well done", rare + 35),
    )


def _one(target_f: int, name: str = "Done") -> tuple[Doneness, ...]:
    return (Doneness("done", name, target_f),)


FOODS: tuple[Food, ...] = (
    Food("beef_steak", "Steak", "Beef", 10, _steak_levels(125)),
    Food("beef_roast", "Beef roast", "Beef", 20, _steak_levels(120)),
    Food(
        "beef_brisket",
        "Brisket",
        "Beef",
        60,
        (Doneness("sliced", "Sliced", 195), Doneness("tender", "Probe tender", 203)),
    ),
    Food("beef_ribs", "Beef ribs", "Beef", 30, _one(203, "Probe tender")),
    Food("beef_ground", "Burgers", "Beef", 3, _one(160, "Safe")),
    Food(
        "pork_chop",
        "Pork chop",
        "Pork",
        5,
        (Doneness("medium", "Medium", 145), Doneness("well", "Well done", 160)),
    ),
    Food("pork_tenderloin", "Pork tenderloin", "Pork", 5, _one(145)),
    Food(
        "pork_shoulder",
        "Pork shoulder",
        "Pork",
        60,
        (Doneness("sliced", "Sliced", 185), Doneness("pulled", "Pulled", 203)),
    ),
    Food("pork_ribs", "Pork ribs", "Pork", 15, _one(198, "Probe tender")),
    Food("sausage", "Sausage", "Pork", 3, _one(160, "Safe")),
    Food("chicken_breast", "Chicken breast", "Poultry", 5, _one(165, "Safe")),
    Food("chicken_thigh", "Chicken thighs", "Poultry", 5, _one(175, "Tender")),
    Food("chicken_whole", "Whole chicken", "Poultry", 15, _one(165, "Safe (breast)")),
    Food("turkey_breast", "Turkey breast", "Poultry", 15, _one(165, "Safe")),
    Food("turkey_whole", "Whole turkey", "Poultry", 30, _one(165, "Safe (breast)")),
    Food("lamb", "Lamb", "Lamb", 10, _steak_levels(125)),
    Food(
        "salmon",
        "Salmon",
        "Fish",
        3,
        (Doneness("medium", "Medium", 125), Doneness("well", "Well done", 145)),
    ),
    Food("fish", "White fish", "Fish", 3, _one(145)),
)

FOODS_BY_ID = {food.id: food for food in FOODS}


def preset_target_c(food_id: str, doneness_id: str) -> float | None:
    """Target of a preset in °C, or None when the preset does not exist."""
    food = FOODS_BY_ID.get(food_id)
    if food is None:
        return None
    for level in food.doneness:
        if level.id == doneness_id:
            return f_to_c(level.target_f)
    return None


def f_to_c(fahrenheit: float) -> float:
    """°F to °C."""
    return (fahrenheit - 32) * 5 / 9


def as_dict() -> list[dict]:
    """The presets, for the card."""
    return [
        {
            "id": food.id,
            "name": food.name,
            "category": food.category,
            "rest_minutes": food.rest_minutes,
            "doneness": [
                {"id": level.id, "name": level.name, "target_c": round(f_to_c(level.target_f), 2)}
                for level in food.doneness
            ],
        }
        for food in FOODS
    ]
