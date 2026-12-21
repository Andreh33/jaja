import {litoralSculpt} from './litoral-mesh';
import {floraSculpt} from './flora-mesh';
import {atalayaSculpt} from './atalaya-mesh';

export function westSculpt(shape:string){
 return floraSculpt(shape)??atalayaSculpt(shape)??litoralSculpt(shape);
}
