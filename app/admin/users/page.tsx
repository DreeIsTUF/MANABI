import { getUsers } from "@/lib/data";
import { UsersView } from "./UsersView";

export default async function UsersPage() {
  const people = await getUsers();
  return <UsersView initialPeople={people} />;
}
