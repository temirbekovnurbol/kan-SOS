import {RequestForm} from "@/components/request-form";import ru from "@/messages/ru.json";
export default function NewRequest(){return <div className="wrap section" style={{maxWidth:760}}><h1>{ru.needBlood}</h1><p className="card" style={{borderLeft:"4px solid var(--orange)"}}>{ru.noPatient}</p><RequestForm/><p className="muted">{ru.noPersonal}</p></div>}
