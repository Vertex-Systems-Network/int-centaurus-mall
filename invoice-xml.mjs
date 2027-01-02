// Base UBL interchange document for validation by the configured service provider.
import {digits} from './shared.mjs'
const escape=s=>String(s??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';')
export function ubl(v){
 const dp=digits(v.market)
 const money=(tag,a)=>'<cbc:'+tag+' currencyID="'+escape(v.currency)+'">'+a.toFixed(dp)+'</cbc:'+tag+'>'
 const item=(tag,a)=>'<cbc:'+tag+'>'+escape(a)+'</cbc:'+tag+'>'
 const block=(tag,a)=>'<cac:'+tag+'>'+a+'</cac:'+tag+'>'
 const scheme=block('TaxScheme',item('ID','VAT'))
 const tax=tag=>block(tag,item('ID',v.taxRate?'S':'Z')+item('Percent',v.taxRate)+scheme)
 const party=(tag,p,supplier=false)=>block(tag,block('Party',
 block('PartyName',item('Name',p.name))+block('PostalAddress',item('StreetName',p.address)+item('CityName',p.city)+block('Country',item('IdentificationCode',p.country||v.market)))+
 (supplier&&v.registration?block('PartyTaxScheme',item('CompanyID',v.registration)+scheme):'')+block('PartyLegalEntity',item('RegistrationName',p.name))))
 const base=v.total-v.tax
 const net=value=>Number((value/(v.taxIncluded?1+v.taxRate/100:1)).toFixed(dp))
 const lines=v.lines.map(x=>net(x.quantity*x.price))
 const subtotal=lines.reduce((a,b)=>a+b,0)
 const shipping=net(v.shipping),discount=net(v.discount)
 const adjustment=base-subtotal-shipping+discount
 const charge=(flag,title,amount)=>amount?block('AllowanceCharge',item('ChargeIndicator',flag)+item('AllowanceChargeReason',title)+money('Amount',amount)+tax('TaxCategory')):''
 const rounding=Number(adjustment.toFixed(dp))
 const delivery=shipping+Math.max(0,rounding),deduction=discount+Math.max(0,-rounding)
 return '<?xml version="1.0" encoding="UTF-8"?>'+
 '<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">'+
 item('UBLVersionID','2.1')+item('ID',v.reference)+item('IssueDate',new Date(v.issueDate).toISOString().slice(0,10))+item('InvoiceTypeCode','380')+item('DocumentCurrencyCode',v.currency)+
 party('AccountingSupplierParty',v.seller,true)+party('AccountingCustomerParty',v.buyer)+
 charge(false,'Promotion',discount)+charge(true,'Delivery',shipping)+charge(rounding>0,'Rounding',Math.abs(rounding))+
 block('TaxTotal',money('TaxAmount',v.tax)+block('TaxSubtotal',money('TaxableAmount',base)+money('TaxAmount',v.tax)+tax('TaxCategory')))+
 block('LegalMonetaryTotal',money('LineExtensionAmount',subtotal)+money('TaxExclusiveAmount',base)+money('TaxInclusiveAmount',v.total)+money('AllowanceTotalAmount',deduction)+money('ChargeTotalAmount',delivery)+money('PayableAmount',v.total))+
 v.lines.map((x,i)=>block('InvoiceLine',item('ID',i+1)+'<cbc:InvoicedQuantity unitCode="C62">'+Number(x.quantity)+'</cbc:InvoicedQuantity>'+money('LineExtensionAmount',lines[i])+block('Item',item('Name',x.title)+block('SellersItemIdentification',item('ID',x.sku))+tax('ClassifiedTaxCategory'))+block('Price',money('PriceAmount',lines[i]/x.quantity)))).join('')+'</Invoice>'
}
