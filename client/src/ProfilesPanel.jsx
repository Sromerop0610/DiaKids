import ChildProfile from "./ChildProfile.jsx";
import TutorProfiles from "./TutorProfiles.jsx";

export default function ProfilesPanel({ user }) {
  if (user?.role === "tutor") {
    return <TutorProfiles />;
  }

  if (user?.role === "nino") {
    return <ChildProfile />;
  }

  return null;
}
