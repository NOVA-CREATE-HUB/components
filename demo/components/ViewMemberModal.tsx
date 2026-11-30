import { CalendarBlankIcon, ClockIcon, EnvelopeIcon, HashIcon, ShieldIcon } from "@phosphor-icons/react/ssr";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalBody,
  ModalFooter,
  ModalClose,
  Button,
  Badge,
  Avatar,
  type BadgeVariant,
} from "@nova-create-hub/components";
import type { DemoMember } from "../data/demoMembers";

interface ViewMemberModalProps {
  member: DemoMember | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function statusVariant(status: string): BadgeVariant {
  switch (status) {
    case "Active":
      return "success";
    case "Suspended":
      return "amber";
    case "Terminated":
      return "fail";
    case "Inactive":
      return "neutral";
    case "Pending":
      return "brand";
    default:
      return "neutral";
  }
}

export function ViewMemberModal({ member, open, onOpenChange }: ViewMemberModalProps) {
  if (!member) return null;

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent showCloseButton>
        <ModalHeader>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Avatar name={member.name} size="lg" />
            <div>
              <ModalTitle>{member.name}</ModalTitle>
              <div style={{ fontSize: 13, color: "var(--nova-text-muted)", marginTop: 2 }}>
                {member.email}
              </div>
            </div>
          </div>
        </ModalHeader>

        <ModalBody>
          <div className="demo-member-detail">
            <div className="demo-member-detail__row">
              <span className="demo-member-detail__icon"><HashIcon size={16} /></span>
              <span className="demo-member-detail__label">ISR</span>
              <span className="demo-member-detail__value">{member.isr}</span>
            </div>
            <div className="demo-member-detail__row">
              <span className="demo-member-detail__icon"><ShieldIcon size={16} /></span>
              <span className="demo-member-detail__label">Primary Role</span>
              <span className="demo-member-detail__value">{member.role}</span>
            </div>
            <div className="demo-member-detail__row">
              <span className="demo-member-detail__icon"><EnvelopeIcon size={16} /></span>
              <span className="demo-member-detail__label">Email</span>
              <span className="demo-member-detail__value">{member.email}</span>
            </div>
            <div className="demo-member-detail__row">
              <span className="demo-member-detail__icon"><CalendarBlankIcon size={16} /></span>
              <span className="demo-member-detail__label">Last Login</span>
              <span className="demo-member-detail__value">
                {member.lastLoginDate}
                <span style={{ color: "var(--nova-text-muted)", marginLeft: 8 }}>
                  <ClockIcon size={13} style={{ verticalAlign: -1, marginRight: 4 }} />
                  {member.lastLoginTime}
                </span>
              </span>
            </div>
            <div className="demo-member-detail__row">
              <span className="demo-member-detail__icon">
                <span style={{ fontSize: 14, lineHeight: 1 }}>●</span>
              </span>
              <span className="demo-member-detail__label">Status</span>
              <span className="demo-member-detail__value">
                <Badge variant={statusVariant(member.status)}>{member.status}</Badge>
              </span>
            </div>
          </div>
        </ModalBody>

        <ModalFooter>
          <ModalClose asChild>
            <Button variant="outline">Close</Button>
          </ModalClose>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
