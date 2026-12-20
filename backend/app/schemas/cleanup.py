from pydantic import BaseModel, computed_field


class DeleteImpact(BaseModel):
    """What deleting an event or activity would remove (shown in the admin confirmation)."""

    registrations: int = 0
    activities: int = 0
    submissions: int = 0
    points_entries: int = 0
    points_total: int = 0
    members_affected: int = 0

    @computed_field  # type: ignore[prop-decorator]
    @property
    def has_participation(self) -> bool:
        return bool(self.registrations or self.submissions or self.points_entries)


class Deleted(BaseModel):
    message: str
    removed: DeleteImpact
