import { PageHeader, Card, SubmitButton } from "@/components/ui";
import { requireRole, MODULE_ACCESS } from "@/lib/authz";
import { createInventoryItem } from "../actions";

export default async function NewInventoryItemPage() {
  await requireRole(...MODULE_ACCESS.inventory);
  return (
    <div className="max-w-xl">
      <PageHeader title="Նոր ապրանք" />
      <Card className="p-6">
        <form action={createInventoryItem} className="space-y-4">
          <div>
            <label htmlFor="name">Անվանում *</label>
            <input id="name" name="name" required className="w-full" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="category">Կատեգորիա</label>
              <select id="category" name="category" className="w-full">
                <option value="Դեղորայք">Դեղորայք</option>
                <option value="Ծախսանյութ">Ծախսանյութ</option>
                <option value="Սարքավորում">Սարքավորում</option>
                <option value="Այլ">Այլ</option>
              </select>
            </div>
            <div>
              <label htmlFor="unit">Չափման միավոր</label>
              <input id="unit" name="unit" defaultValue="հատ" className="w-full" />
            </div>
            <div>
              <label htmlFor="quantity">Սկզբնական քանակ</label>
              <input
                id="quantity"
                name="quantity"
                type="number"
                min={0}
                defaultValue={0}
                className="w-full"
              />
            </div>
            <div>
              <label htmlFor="minQuantity">Նվազագույն շեմ</label>
              <input
                id="minQuantity"
                name="minQuantity"
                type="number"
                min={0}
                defaultValue={0}
                className="w-full"
              />
            </div>
            <div>
              <label htmlFor="expiryDate">Պիտանելիության ժամկետ</label>
              <input id="expiryDate" name="expiryDate" type="date" className="w-full" />
            </div>
            <div>
              <label htmlFor="supplier">Մատակարար</label>
              <input id="supplier" name="supplier" className="w-full" />
            </div>
          </div>
          <div className="flex justify-end">
            <SubmitButton>Ավելացնել</SubmitButton>
          </div>
        </form>
      </Card>
    </div>
  );
}
