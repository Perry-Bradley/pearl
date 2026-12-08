from content.guides_part1 import GUIDES_PART_1
from content.guides_part2 import GUIDES_PART_2

ALL_GUIDES = GUIDES_PART_1 + GUIDES_PART_2
GUIDES_BY_SLUG = {g["slug"]: g for g in ALL_GUIDES}
